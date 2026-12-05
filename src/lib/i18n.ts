export type AppLanguage = "en" | "hi";

export const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  en: {
    appName: "Meredian",
    today: "Today",
    calendar: "Calendar",
    studyBrowser: "Study Browser",
    focus: "Focus",
    papers: "Papers",
    settings: "Settings",
    language: "Language",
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
    today: "आज",
    calendar: "कैलेंडर",
    studyBrowser: "स्टडी ब्राउज़र",
    focus: "फ़ोकस",
    papers: "पेपर्स",
    settings: "सेटिंग्स",
    language: "भाषा",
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
