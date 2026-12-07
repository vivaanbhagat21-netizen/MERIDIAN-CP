export type AppLanguage = "en" | "hi";

export const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  en: {
    appName: "Meredian",
    schoolWorkspace: "School Workspace",
    home: "Home",
    today: "Today",
    browser: "Browser",
    studyBrowser: "Study Browser",
    focus: "Focus",
    focusTimer: "Focus Timer",
    calendar: "Calendar",
    revision: "Revision",
    savedLogins: "Saved Logins",
    papers: "Papers",
    settings: "Settings",
    themePalette: "Theme Palette",
    language: "Language",
    dismiss: "Dismiss",
    english: "English",
    hindi: "हिन्दी",
    startFocus: "Start Focus",
    stopFocus: "Stop Focus",
    crawlAssignments: "Crawl Assignments",
    addTask: "Add Task",
    noOpenTasks: "No open tasks! Crawl school pages or chart a personal task to populate your calendar."
  },
  hi: {
    appName: "मेरेडियन",
    schoolWorkspace: "स्कूल वर्कस्पेस",
    home: "होम",
    today: "आज",
    browser: "ब्राउज़र",
    studyBrowser: "स्टडी ब्राउज़र",
    focus: "फ़ोकस",
    focusTimer: "फ़ोकस टाइमर",
    calendar: "कैलेंडर",
    revision: "रिवीजन",
    savedLogins: "सेव्ड लॉगिन",
    papers: "पेपर्स",
    settings: "सेटिंग्स",
    themePalette: "थीम पैलेट",
    language: "भाषा",
    dismiss: "हटाएँ",
    english: "English",
    hindi: "हिन्दी",
    startFocus: "फ़ोकस शुरू करें",
    stopFocus: "फ़ोकस रोकें",
    crawlAssignments: "असाइनमेंट क्रॉल करें",
    addTask: "कार्य जोड़ें",
    noOpenTasks: "कोई खुला कार्य नहीं है! अपना कैलेंडर भरने के लिए स्कूल पेज क्रॉल करें या नया कार्य जोड़ें।"
  }
};

export function t(lang: AppLanguage, key: string): string {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? key;
}
