import {
  app,
  BrowserWindow,
  ipcMain,
  Notification,
  dialog,
  shell,
  Tray,
  Menu,
  nativeImage,
  globalShortcut,
  screen,
  session as electronSession
} from "electron";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { exec, spawn } from "node:child_process";
import { decryptJson, encryptJson, hashPassword, verifyPassword } from "./crypto.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = !app.isPackaged;
const CHROME_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36";

app.userAgentFallback = CHROME_USER_AGENT;

app.on("web-contents-created", (_event, contents) => {
  contents.setUserAgent(CHROME_USER_AGENT);

  contents.setWindowOpenHandler(({ url }) => {
    return {
      action: "allow",
      overrideBrowserWindowOptions: {
        width: 580,
        height: 720,
        autoHideMenuBar: true,
        backgroundColor: "#ffffff",
        webPreferences: {
          partition: "persist:meredian-school-google",
          userAgent: CHROME_USER_AGENT
        }
      }
    };
  });
});

app.on("browser-window-created", (_event, win) => {
  try {
    win.removeMenu();
  } catch {}
});

let mainWindow;
let tray;
let isQuitting = false;
let hotkeyProcess = null;
let session = null;
let reminderTimer;
let focusTimer;
let focusState = {
  active: false,
  mode: "pomodoro",
  remainingMs: 0,
  running: false,
  blockedApps: [],
  blockedSites: []
};

function dataDir() {
  return app.getPath("userData");
}

function backendDir() {
  return app.isPackaged
    ? path.join(process.resourcesPath, "backend")
    : path.join(__dirname, "..", "backend");
}

function readJson(file, fallback) {
  const target = path.join(dataDir(), file);
  if (!fs.existsSync(target)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(target, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.mkdirSync(dataDir(), { recursive: true });
  fs.writeFileSync(path.join(dataDir(), file), JSON.stringify(value, null, 2), "utf8");
}

function uploadsDir() {
  const dir = path.join(dataDir(), "revision-files");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function uiIndex() {
  return path.join(__dirname, "..", "dist", "index.html");
}

function loadInterface() {
  const dist = uiIndex();
  const useVite = process.env.MEREDIAN_DEV === "1" || process.argv.includes("--dev");
  if (useVite) {
    mainWindow.loadURL("http://127.0.0.1:5173");
    return;
  }
  if (fs.existsSync(dist)) {
    mainWindow.loadFile(dist);
    return;
  }
  mainWindow.loadURL("http://127.0.0.1:5173");
}

function createWindow() {
  if (mainWindow) {
    showHelm();
    return;
  }
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 740,
    backgroundColor: "#041525",
    title: "Meredian",
    autoHideMenuBar: true,
    show: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      sandbox: false
    }
  });

  loadInterface();
  mainWindow.webContents.on("did-fail-load", () => {
    const dist = uiIndex();
    if (fs.existsSync(dist) && !mainWindow.webContents.getURL().startsWith("file:")) {
      mainWindow.loadFile(dist);
    }
  });
  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function helmShortcutAccelerators() {
  if (process.platform === "darwin") {
    /* Fn is a hardware key Electron cannot bind; Control+Command+M is the Mac equivalent of Win+Alt+M. */
    return ["Control+Command+M", "Alt+Command+M"];
  }
  return ["Control+Alt+M", "Alt+Shift+M"];
}

function helmShortcutLabel() {
  return process.platform === "darwin" ? "⌃⌘M" : "Win+Alt+M";
}

function formatTimerMs(ms) {
  const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function showHelm() {
  if (!mainWindow) {
    createWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.moveTop();
  mainWindow.setAlwaysOnTop(true);
  app.focus({ steal: true });
  mainWindow.focus();
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.setAlwaysOnTop(false);
  }, 400);
}

function registerHelmHotkey() {
  for (const accelerator of helmShortcutAccelerators()) {
    const ok = globalShortcut.register(accelerator, showHelm);
    if (!ok) console.warn(`Could not register ${accelerator}`);
  }
  if (process.platform !== "win32") return;
  const hotkeyScript = path.join(__dirname, "win-hotkey.ps1");
  if (hotkeyProcess || !fs.existsSync(hotkeyScript)) return;
  hotkeyProcess = spawn(
    "powershell.exe",
    ["-NoProfile", "-STA", "-ExecutionPolicy", "Bypass", "-File", hotkeyScript],
    { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
  );
  hotkeyProcess.stdout.setEncoding("utf8");
  hotkeyProcess.stdout.on("data", (chunk) => {
    if (String(chunk).includes("HOTKEY")) showHelm();
  });
  hotkeyProcess.on("error", () => {
    hotkeyProcess = null;
  });
}

function applyAutoLaunch(enabled) {
  app.setLoginItemSettings({
    openAtLogin: Boolean(enabled),
    openAsHidden: false,
    path: process.execPath,
    args: app.isPackaged ? [] : [path.join(__dirname, "..")]
  });
}

function sendToWindow(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
  if (channel === "focus:tick") {
    updateTimerWindow(payload);
  }
}

function notify(title, body) {
  if (!Notification.isSupported()) return;
  const toast = new Notification({ title, body, silent: false });
  toast.show();
  sendToWindow("notice", { title, body, at: Date.now() });
}

function reminderLeadMs(task) {
  const difficulty = Number(task.difficulty || 3);
  const lengthMin = Number(task.lengthMinutes || 45);
  const base = 3 * 24 * 60 * 60 * 1000;
  const difficultyBoost = ((difficulty - 1) / 4) * 2 * 24 * 60 * 60 * 1000;
  const lengthBoost = Math.min(lengthMin / 180, 1) * 24 * 60 * 60 * 1000;
  return Math.round(base + difficultyBoost + lengthBoost);
}

function tickReminders() {
  if (!session) return;
  const store = readJson("workspace.json", { tasks: [], notices: [] });
  const now = Date.now();
  let changed = false;
  for (const task of store.tasks || []) {
    if (task.done || !task.due) continue;
    const due = new Date(task.due).getTime();
    if (Number.isNaN(due)) continue;
    const lead = reminderLeadMs(task);
    const first = due - lead;
    const dayOf = due - 2 * 60 * 60 * 1000;
    const marks = task.remindersSent || [];
    const fire = (key, title, body) => {
      if (marks.includes(key)) return;
      notify(title, body);
      marks.push(key);
      task.remindersSent = marks;
      changed = true;
    };
    if (now >= first && now < due) {
      fire(
        "lead",
        "Meredian · Due Soon",
        `${task.title} is due soon. Difficulty ${task.difficulty}/5 · ${task.lengthMinutes || 45} min. Plan it now.`
      );
    }
    if (now >= dayOf && now < due) {
      fire(
        "day-of",
        "Meredian · Due in 2 Hours",
        `${task.title} is due in about two hours.`
      );
    }
    if (now >= due && !task.done) {
      fire("overdue", "Meredian overdue", `${task.title} has passed its due time.`);
    }
  }
  if (changed) writeJson("workspace.json", store);
}

function tickFocus() {
  if (!focusState.active || !focusState.running) return;
  if (focusState.mode === "stopwatch") {
    focusState.remainingMs += 1000;
  } else {
    focusState.remainingMs = Math.max(0, focusState.remainingMs - 1000);
  }
  sendToWindow("focus:tick", { ...focusState });
  if (focusState.mode !== "stopwatch" && focusState.remainingMs <= 0) {
    focusState.running = false;
    notify("Focus Timer complete", "Your focus session is complete. Take a short break.");
    sendToWindow("focus:tick", { ...focusState });
  }
  if (focusState.blockedApps?.length) {
    const list = focusState.blockedApps.map((n) => n.toLowerCase());
    if (process.platform === "win32") {
      exec("tasklist /fo csv /nh", { windowsHide: true }, (error, stdout) => {
        if (error || !stdout) return;
        const running = stdout
          .split(/\r?\n/)
          .map((line) => line.replace(/^"|"$/g, "").split('","')[0]?.replaceAll('"', "").toLowerCase())
          .filter(Boolean);
        const hits = [...new Set(running.filter((name) => list.some((blocked) => name.includes(blocked.replace(".exe", "")))))];
        if (!hits.length) return;
        sendToWindow("focus:blocked", { apps: hits });
        if (focusState.enforce) {
          for (const appName of hits) {
            spawn("taskkill", ["/IM", appName, "/F"], { windowsHide: true });
          }
        }
      });
    } else if (process.platform === "darwin") {
      exec("ps -eo comm", (error, stdout) => {
        if (error || !stdout) return;
        const running = stdout
          .split(/\r?\n/)
          .map((line) => path.basename(line.trim()).toLowerCase())
          .filter(Boolean);
        const hits = [...new Set(running.filter((name) => list.some((blocked) => name.includes(blocked.replace(/\.app$|\.exe$/i, "")))))];
        if (!hits.length) return;
        sendToWindow("focus:blocked", { apps: hits });
        if (focusState.enforce) {
          for (const appName of hits) {
            spawn("pkill", ["-9", "-i", "-x", appName]);
          }
        }
      });
    }
  }
}

let trayConfig = {
  showQuickOpen: true,
  showFocusMenu: true,
  showRestart: true
};

function startFocusFromTray(mode, minutes) {
  focusState = {
    ...focusState,
    active: true,
    mode,
    running: true,
    remainingMs: minutes * 60 * 1000
  };
  showTimerWindow();
  sendToWindow("focus:tick", { ...focusState });
}

function rebuildTrayMenu() {
  if (!tray) return;
  const label = helmShortcutLabel();
  const template = [];
  if (trayConfig.showQuickOpen !== false) {
    template.push({ label: `Open Meredian\t${label}`, click: showHelm });
  }
  if (trayConfig.showFocusMenu !== false) {
    template.push({
      label: "Focus Time",
      submenu: [
        { label: "Pomodoro (25m)", click: () => startFocusFromTray("pomodoro", 25) },
        { label: "Deep Focus (50m)", click: () => startFocusFromTray("focus", 50) },
        { label: "Short Break (5m)", click: () => startFocusFromTray("break", 5) },
        { label: "Stopwatch", click: () => startFocusFromTray("stopwatch", 0) },
        { type: "separator" },
        {
          label: "Stop Focus",
          click: () => {
            focusState = { ...focusState, running: false };
            hideTimerWindow();
            sendToWindow("focus:tick", { ...focusState });
          }
        }
      ]
    });
  }
  if (trayConfig.showRestart !== false) {
    template.push({
      label: "Restart Meredian",
      click: () => {
        isQuitting = true;
        app.relaunch();
        app.exit(0);
      }
    });
  }
  template.push({ type: "separator" });
  template.push({
    label: "Quit Meredian",
    click: () => {
      isQuitting = true;
      app.quit();
    }
  });
  tray.setContextMenu(Menu.buildFromTemplate(template));
}

function createTray() {
  const trayPath = path.join(__dirname, "tray.png");
  const iconPath = path.join(__dirname, "icon.png");
  let image;
  if (fs.existsSync(trayPath)) {
    image = nativeImage.createFromPath(trayPath).resize({ width: 18, height: 18 });
  } else if (fs.existsSync(iconPath)) {
    image = nativeImage.createFromPath(iconPath).resize({ width: 18, height: 18 });
  } else {
    image = nativeImage.createEmpty();
  }
  tray = new Tray(image);
  tray.setToolTip(`Meredian · ${helmShortcutLabel()}`);
  rebuildTrayMenu();
  tray.on("click", showHelm);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    showHelm();
  });
}

app.whenReady().then(() => {
  if (process.platform === "win32") {
    app.setAppUserModelId("com.meredian.desktop");
  }
  const googleSession = electronSession.fromPartition("persist:meredian-school-google");
  googleSession.setUserAgent(CHROME_USER_AGENT);
  googleSession.webRequest.onBeforeSendHeaders((details, callback) => {
    details.requestHeaders["User-Agent"] = CHROME_USER_AGENT;
    delete details.requestHeaders["sec-ch-ua"];
    delete details.requestHeaders["sec-ch-ua-mobile"];
    delete details.requestHeaders["sec-ch-ua-platform"];
    callback({ cancel: false, requestHeaders: details.requestHeaders });
  });

  const settings = readJson("settings.json", { theme: "abyss-current", openAtLogin: false });
  applyAutoLaunch(Boolean(settings.openAtLogin));
  createWindow();
  attachWebBlockers(electronSession.defaultSession);
  app.on("web-contents-created", (_event, contents) => {
    attachWebBlockers(contents.session);
  });
  createTray();
  registerHelmHotkey();
  reminderTimer = setInterval(tickReminders, 30_000);
  focusTimer = setInterval(tickFocus, 1000);
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else showHelm();
  });
});

app.on("window-all-closed", () => {
  /* stay in the tray so Win+Alt+M still opens the helm */
});

app.on("before-quit", () => {
  isQuitting = true;
  globalShortcut.unregisterAll();
  if (hotkeyProcess) {
    try {
      hotkeyProcess.kill();
    } catch {
      /* already gone */
    }
    hotkeyProcess = null;
  }
  clearInterval(reminderTimer);
  clearInterval(focusTimer);
});

function requireSession() {
  if (!session) throw new Error("Sign in first.");
  return session;
}

ipcMain.handle("auth:session", () => {
  if (!session) return null;
  return {
    id: session.id,
    name: session.name,
    email: session.email,
    schoolGmail: session.schoolGmail || session.email,
    school: session.school
  };
});

ipcMain.handle("auth:signup", (_e, payload) => {
  const users = readJson("users.json", []);
  const schoolGmail = String(payload.schoolGmail || payload.email || "").trim().toLowerCase();
  if (!schoolGmail || !payload.password || !payload.name) {
    throw new Error("Name, School Gmail and password are required.");
  }
  if (users.some((u) => u.email === schoolGmail || u.schoolGmail === schoolGmail)) {
    throw new Error("An account with that School Gmail already exists.");
  }
  const { salt, hash } = hashPassword(payload.password);
  const user = {
    id: `u_${Date.now()}`,
    name: payload.name.trim(),
    email: schoolGmail,
    schoolGmail,
    school: payload.school?.trim() || "",
    salt,
    hash,
    createdAt: new Date().toISOString()
  };
  users.push(user);
  writeJson("users.json", users);
  session = { ...user, secret: payload.password };
  const workspace = {
    tasks: [],
    curriculum: { subjects: [], exams: [], notes: "" },
    lms: { provider: "school-gmail", portalUrl: "https://mail.google.com" },
    files: [],
    papers: []
  };
  writeJson("workspace.json", workspace);
  writeJson("vault.enc.json", { blob: encryptJson({ credentials: [] }, payload.password) });
  return { id: user.id, name: user.name, email: user.email, schoolGmail: user.schoolGmail, school: user.school };
});

ipcMain.handle("auth:login", (_e, payload) => {
  const users = readJson("users.json", []);
  const key = String(payload.schoolGmail || payload.email || "").trim().toLowerCase();
  const matches = users.filter(
    (u) =>
      String(u.email || "").trim().toLowerCase() === key ||
      String(u.schoolGmail || "").trim().toLowerCase() === key
  );
  if (matches.length === 0) {
    throw new Error(`No Meredian account found for ${key}. Try signing up or check your School Gmail.`);
  }
  const user = matches.find((u) => verifyPassword(String(payload.password || ""), u.salt, u.hash));
  if (!user) {
    throw new Error("Incorrect Meredian master password. (Note: this is the password you created for Meredian, not your Google/Toddle password.)");
  }
  session = { ...user, secret: payload.password };
  return { id: user.id, name: user.name, email: user.email, schoolGmail: user.schoolGmail || user.email, school: user.school };
});

ipcMain.handle("auth:update-profile", (_e, payload) => {
  requireSession();
  const users = readJson("users.json", []);
  const idx = users.findIndex((u) => u.id === session.id);
  if (idx !== -1) {
    if (payload.name) users[idx].name = payload.name.trim();
    if (payload.school) users[idx].school = payload.school.trim();
    if (payload.schoolGmail) {
      users[idx].schoolGmail = payload.schoolGmail.trim().toLowerCase();
      users[idx].email = payload.schoolGmail.trim().toLowerCase();
    }
    writeJson("users.json", users);
    session = { ...session, ...users[idx] };
  }
  return {
    id: session.id,
    name: session.name,
    email: session.email,
    schoolGmail: session.schoolGmail || session.email,
    school: session.school
  };
});

ipcMain.handle("auth:logout", () => {
  session = null;
  focusState.active = false;
  return true;
});

ipcMain.handle("settings:get", () => {
  const settings = readJson("settings.json", {
    theme: "abyss-current",
    openAtLogin: true,
    reminderSound: true
  });
  return settings;
});

ipcMain.handle("settings:set", (_e, patch) => {
  const settings = {
    ...readJson("settings.json", { theme: "abyss-current", openAtLogin: true }),
    ...patch
  };
  writeJson("settings.json", settings);
  if (Object.prototype.hasOwnProperty.call(patch, "openAtLogin")) {
    applyAutoLaunch(settings.openAtLogin);
  }
  return settings;
});

ipcMain.handle("workspace:get", () => {
  requireSession();
  return readJson("workspace.json", { tasks: [], curriculum: {}, lms: {}, files: [], papers: [] });
});

ipcMain.handle("workspace:set", (_e, workspace) => {
  requireSession();
  writeJson("workspace.json", workspace);
  return workspace;
});

ipcMain.handle("workspace:reset", () => {
  requireSession();
  const fresh = {
    tasks: [],
    curriculum: { subjects: [], exams: [], notes: "" },
    lms: { provider: "school-gmail", portalUrl: "https://mail.google.com" },
    files: [],
    papers: []
  };
  writeJson("workspace.json", fresh);
  return fresh;
});

ipcMain.handle("vault:list", () => {
  requireSession();
  const packed = readJson("vault.enc.json", null);
  if (!packed?.blob) return [];
  try {
    return decryptJson(packed.blob, session.secret).credentials || [];
  } catch {
    throw new Error("Vault could not be unlocked.");
  }
});

ipcMain.handle("vault:save", (_e, credentials) => {
  requireSession();
  writeJson("vault.enc.json", { blob: encryptJson({ credentials }, session.secret) });
  return true;
});

ipcMain.handle("patterns:list", () => {
  const dir = path.join(backendDir(), "paper-patterns");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => {
      const full = path.join(dir, name);
      const markdown = fs.readFileSync(full, "utf8");
      const title = markdown.split(/\r?\n/).find((line) => line.startsWith("# "))?.slice(2) || name;
      return { id: name, title, markdown };
    });
});

ipcMain.handle("files:save", async (_e, incoming) => {
  requireSession();
  const workspace = readJson("workspace.json", { files: [] });
  if ((workspace.files || []).length + incoming.length > 30) {
    throw new Error("Revision holds 30 files at most.");
  }
  const saved = [];
  for (const file of incoming) {
    const safe = `${Date.now()}_${file.name.replace(/[^\w.\- ]+/g, "_")}`;
    const dest = path.join(uploadsDir(), safe);
    fs.writeFileSync(dest, Buffer.from(file.data, "base64"));
    let extracted = "";
    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith(".txt") || lowerName.endsWith(".md") || lowerName.endsWith(".csv") || lowerName.endsWith(".json")) {
      extracted = Buffer.from(file.data, "base64").toString("utf8");
    } else if (lowerName.endsWith(".docx")) {
      try {
        const mammoth = await import("mammoth");
        const result = await mammoth.extractRawText({ path: dest });
        extracted = result.value || "";
      } catch (docErr) {
        console.error("DOCX extraction error:", docErr);
      }
    } else if (lowerName.endsWith(".pdf")) {
      try {
        const { PDFParse } = await import("pdf-parse");
        const dataBuffer = fs.readFileSync(dest);
        const parser = new PDFParse({ data: dataBuffer });
        const res = await parser.getText();
        extracted = res?.text || (typeof res === "string" ? res : "");
        if (typeof parser.destroy === "function") await parser.destroy();
      } catch (pdfErr) {
        console.error("PDF extraction error:", pdfErr);
      }
    }
    saved.push({
      id: `f_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      name: file.name,
      path: dest,
      size: file.size,
      extracted: extracted.slice(0, 20000),
      uploadedAt: new Date().toISOString()
    });
  }
  workspace.files = [...(workspace.files || []), ...saved];
  writeJson("workspace.json", workspace);
  return workspace.files;
});

ipcMain.handle("files:remove", (_e, id) => {
  requireSession();
  const workspace = readJson("workspace.json", { files: [] });
  const found = (workspace.files || []).find((f) => f.id === id);
  if (found?.path && fs.existsSync(found.path)) fs.unlinkSync(found.path);
  workspace.files = (workspace.files || []).filter((f) => f.id !== id);
  writeJson("workspace.json", workspace);
  return workspace.files;
});

ipcMain.handle("files:pick-downloads", async () => {
  requireSession();
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Analyze personal downloads",
    properties: ["openFile", "multiSelections"],
    filters: [
      { name: "Academic files", extensions: ["pdf", "docx", "txt", "csv", "ics", "json", "md"] }
    ]
  });
  if (result.canceled) return [];
  return result.filePaths.map((filePath) => {
    const name = path.basename(filePath);
    const dueMatch = name.match(/(20\d{2}[-_.]?\d{2}[-_.]?\d{2})/);
    const due = dueMatch
      ? dueMatch[1].replace(/[_.]/g, "-").replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3")
      : null;
    return {
      title: name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
      source: "download",
      filePath,
      due: due ? `${due}T16:00:00` : null
    };
  });
});

let timerWindow = null;

function showTimerWindow() {
  if (timerWindow && !timerWindow.isDestroyed()) {
    updateTimerWindow(focusState);
    if (!timerWindow.isVisible()) timerWindow.showInactive();
    return;
  }
  const { workArea } = screen.getPrimaryDisplay();
  const width = 228;
  const height = 78;
  const x = Math.round(workArea.x + workArea.width - width - 20);
  const y = Math.round(workArea.y + workArea.height - height - 20);

  timerWindow = new BrowserWindow({
    width,
    height,
    x,
    y,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    focusable: true,
    hasShadow: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  timerWindow.setAlwaysOnTop(true, "floating");
  timerWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%;
    background: transparent;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    user-select: none;
    overflow: hidden;
  }
  .pill {
    width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 16px;
    border-radius: 16px;
    background: rgba(17, 19, 24, 0.92);
    border: 1px solid rgba(255, 255, 255, 0.14);
    color: #f4f6fb;
    -webkit-app-region: drag;
  }
  .left { display: flex; flex-direction: column; gap: 2px; }
  .mode {
    font-size: 10px; font-weight: 700; letter-spacing: 0.1em;
    text-transform: uppercase; color: #7dd3fc;
  }
  .time {
    font-size: 28px; font-weight: 700; line-height: 1.05;
    font-variant-numeric: tabular-nums;
  }
  .close {
    -webkit-app-region: no-drag;
    width: 24px; height: 24px; border-radius: 999px;
    border: none; background: rgba(255, 255, 255, 0.08);
    color: #cbd5e1; font-size: 14px; line-height: 1;
    cursor: pointer; display: grid; place-items: center;
  }
  .close:hover { background: rgba(255, 255, 255, 0.18); color: #fff; }
</style>
</head>
<body>
  <div class="pill">
    <div class="left">
      <div class="mode" id="mode">FOCUS</div>
      <div class="time" id="time">00:00</div>
    </div>
    <button class="close" title="Hide timer" onclick="window.close()">×</button>
  </div>
</body>
</html>`;

  timerWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  timerWindow.once("ready-to-show", () => {
    updateTimerWindow(focusState);
    timerWindow.showInactive();
  });
  timerWindow.on("closed", () => {
    timerWindow = null;
  });
}

function hideTimerWindow() {
  if (timerWindow && !timerWindow.isDestroyed()) {
    timerWindow.hide();
  }
}

function updateTimerWindow(state) {
  if (!timerWindow || timerWindow.isDestroyed()) return;
  const modeLabel = String(state?.mode || "focus").toUpperCase();
  const timeText = formatTimerMs(state?.remainingMs ?? 0);
  timerWindow.webContents
    .executeJavaScript(
      `document.getElementById('mode').textContent=${JSON.stringify(modeLabel)};` +
      `document.getElementById('time').textContent=${JSON.stringify(timeText)};`,
      true
    )
    .catch(() => {});
}

function normalizeSiteDomain(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split(":")[0];
}

function isUrlBlocked(url) {
  if (!focusState.running || !focusState.enforce || !focusState.blockedSites?.length) return false;
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    return focusState.blockedSites.some((site) => {
      const clean = normalizeSiteDomain(site);
      return clean && (host === clean || host.endsWith(`.${clean}`));
    });
  } catch {
    return false;
  }
}

const HOSTS_BEGIN = "# BEGIN MEREDIAN FOCUS BLOCK";
const HOSTS_END = "# END MEREDIAN FOCUS BLOCK";

function syncHostsBlock(enable) {
  const hostsPath =
    process.platform === "win32"
      ? path.join(process.env.SystemRoot || "C:\\Windows", "System32", "drivers", "etc", "hosts")
      : "/etc/hosts";
  try {
    let content = fs.readFileSync(hostsPath, "utf8");
    const blockRegex = new RegExp(`\\r?\\n?${HOSTS_BEGIN}[\\s\\S]*?${HOSTS_END}\\r?\\n?`, "g");
    content = content.replace(blockRegex, "");
    if (enable && focusState.blockedSites?.length) {
      const lines = [HOSTS_BEGIN];
      for (const site of focusState.blockedSites) {
        const clean = normalizeSiteDomain(site);
        if (!clean) continue;
        lines.push(`127.0.0.1 ${clean}`);
        lines.push(`127.0.0.1 www.${clean}`);
      }
      lines.push(HOSTS_END);
      const eol = process.platform === "win32" ? "\r\n" : "\n";
      content = `${content.trimEnd()}${eol}${lines.join(eol)}${eol}`;
    }
    fs.writeFileSync(hostsPath, content, "utf8");
  } catch {
    // Non-admin users cannot edit system hosts; in-app webview blocking still applies.
  }
}

function attachWebBlockers(targetSession) {
  if (!targetSession || targetSession.__meredianBlockerAttached) return;
  targetSession.__meredianBlockerAttached = true;
  targetSession.webRequest.onBeforeRequest({ urls: ["*://*/*"] }, (details, callback) => {
    if (isUrlBlocked(details.url)) {
      sendToWindow("focus:blocked", { sites: [details.url] });
      callback({ cancel: true });
      return;
    }
    callback({ cancel: false });
  });
}

ipcMain.handle("tray:configure", (_e, next) => {
  trayConfig = { ...trayConfig, ...next };
  rebuildTrayMenu();
  return trayConfig;
});

ipcMain.handle("focus:set", (_e, next) => {
  focusState = { ...focusState, ...next };
  if (focusState.running) {
    showTimerWindow();
    syncHostsBlock(Boolean(focusState.enforce));
  } else {
    hideTimerWindow();
    syncHostsBlock(false);
  }
  return focusState;
});

ipcMain.handle("notify:show", (_e, payload) => {
  notify(payload.title || "Meredian", payload.body || "");
  return true;
});

ipcMain.handle("shell:open", (_e, url) => {
  if (typeof url === "string" && /^https?:\/\//i.test(url)) {
    shell.openExternal(url);
  }
  return true;
});

ipcMain.handle("app:restart", () => {
  isQuitting = true;
  app.relaunch();
  app.exit(0);
  return true;
});

ipcMain.handle("app:quit", () => {
  isQuitting = true;
  app.quit();
  return true;
});
