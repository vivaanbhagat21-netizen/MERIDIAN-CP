# Meredian for Windows and macOS

Student academic helm: centered on **School Gmail & Google Workspace for Education**, encrypted LMS vault, private study browser, deep focus with audio chimes and process sealing, task calendar with difficulty-based reminders and email announcement parsing, and a revision atelier that extracts PDF/Word notes and cuts practice papers according to school paper patterns.

## Downloads

Latest GitHub Releases: [MERIDIAN-CP Releases](https://github.com/vivaanbhagat21-netizen/MERIDIAN-CP/releases)

| Platform | Release | Files |
| --- | --- | --- |
| Windows | [Windows release](https://github.com/vivaanbhagat21-netizen/MERIDIAN-CP/releases/tag/v1.0.1-windows) | NSIS installer (`*-setup.exe`) and portable (`*-portable.exe`) |
| macOS | [macOS release](https://github.com/vivaanbhagat21-netizen/MERIDIAN-CP/releases/tag/v1.0.1-macos) | Apple Silicon (`*-mac-arm64.dmg`) and Intel (`*-mac-x64.dmg`) |

macOS builds are unsigned. After opening the DMG, you may need **System Settings → Privacy & Security** to allow Meredian to run.

## Run from source

```powershell
git clone https://github.com/vivaanbhagat21-netizen/MERIDIAN-CP.git
cd MERIDIAN-CP
npm install
npm run dev
```

The window opens automatically. Register with your **School Gmail**, then explore Helm, Study Passage, Deep Focus, Task Calendar, Revision Atelier, Tide Vault, and Settings.

## Build installers locally

Windows (from a Windows machine):

```powershell
npm run build:win
```

macOS (from a Mac):

```bash
npm run build:mac
```

Artifacts land in `release/`. Pushing a `v*` tag runs GitHub Actions, which publishes a **Windows** release and a **macOS** release.

## Features & School Gmail Integration

- **School Gmail & Google Workspace**: Built-in compatibility with `@school.edu`, `@school.org`, `@student.*`, and `@gmail.com` accounts. Direct access to School Gmail, Google Classroom, Google Drive, and Google Calendar inside Study Passage with Chromium desktop User-Agent spoofing to ensure seamless Google login without browser blocks.
- **Task Calendar & Academic Grading**: Month Grid & Chronological List views with a dedicated Undated Assignments drawer. Safe chronological sorting, intelligent assignment grading engine with rubric criteria (Criterion A–D, IA, EE, TOK) and point value evaluation. Assignments without due dates are explicitly categorized and kept at low baseline priority rather than artificially urgent.
- **Universal Academic Webpage Crawler**: Inside Study Passage, crawl assignments, coursework, and deadlines from any permitted webpage or school portal (Google Classroom, Toddle, Canvas LMS, ManageBac, or custom school sites). Includes domain permission management and interactive task import preview with grading evaluation.
- **Revision Atelier**: Max 30 notes with full PDF text extraction via `pdf-parse`, DOCX text extraction via Mammoth, practice exam generator from markdown patterns, printable practice papers (Print / Save as PDF), and saved paper history.
- **Deep Focus**: Pomodoro, Timer with custom duration input, and Stopwatch. Audio completion chimes synthesized via Web Audio API. Sealed channels monitor and terminate banned Windows distraction apps.
- **Tide Vault**: AES-256-GCM encrypted storage for School Gmail, LMS, and portal credentials with reveal/hide password toggles and direct "Launch in Passage" actions.
- **11 Curated Color Schemes & UI Choices**: Abyss Current (navy), Midnight Nebula (violet/magenta), Nordic Slate (graphite/ice cyan), Neo Tokyo (OLED emerald/cyan), Crimson Eclipse (red), Solar Flare (amber/orange), Rose Quartz (blush/coral), Paperback Scholar (archival cream/oxford blue), Ivory Canopy (paper white/forest green), Matcha Botanical (sage/olive), and Gilded Meridian (amber/ivory). Plus UI Layout Density (Spacious vs Compact), Visual Ambiance controls (Cosmic Glow vs Clean Studio), and 1-click sidebar theme switching.
