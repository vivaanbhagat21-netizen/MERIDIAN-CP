import type { Task } from "../types";
import { uid } from "./dates";

export type AcademicTaskDraft = {
  title: string;
  subject?: string;
  due?: string | null;
  noDueDate?: boolean;
  notes?: string;
  points?: number | string;
  rubricCriterion?: string;
  gradeType?: string;
  done?: boolean;
  url?: string;
  sourceUrl?: string;
};

export type RankedAcademicTask = Task & {
  rankScore: number;
  urgencyLabel: string;
  noDueDate?: boolean;
  points?: number | string;
  gradeType?: string;
  rubricCriterion?: string;
  targetGrade?: string;
};

// High stakes assessments (Difficulty 5)
const HIGH_STAKES_KEYWORDS = [
  "ia",
  "internal assessment",
  "extended essay",
  "ee",
  "tok essay",
  "theory of knowledge",
  "tok exhibition",
  "personal project",
  "myp project",
  "exhibition",
  "final exam",
  "mock exam",
  "summative assessment",
  "summative",
  "portfolio submission",
  "capstone",
  "term paper",
  "dissertation",
  "final draft"
];

// Substantial coursework & unit evaluations (Difficulty 4)
const MEDIUM_HIGH_KEYWORDS = [
  "lab report",
  "research paper",
  "formal essay",
  "oral presentation",
  "investigation",
  "case study",
  "unit test",
  "criterion a",
  "criterion b",
  "criterion c",
  "criterion d",
  "midterm",
  "performance task",
  "design project",
  "analysis essay"
];

// Regular practice & formative work (Difficulty 3)
const MEDIUM_KEYWORDS = [
  "problem set",
  "worksheet",
  "exercise",
  "questions",
  "formative",
  "homework",
  "assignment",
  "quiz",
  "draft",
  "reflection",
  "discussion board",
  "chapter questions",
  "practice set"
];

// Light checks & quick activities (Difficulty 1 - 2)
const LOW_STAKES_KEYWORDS = [
  "reading",
  "check-in",
  "exit ticket",
  "survey",
  "attendance",
  "sign-up",
  "prep",
  "notebook check",
  "warm up"
];

/**
 * Intelligent Academic Grading & Difficulty Evaluation
 * Analyzes title, description, and points to determine accurate difficulty (1-5),
 * required focus minutes, grade type, rubric criteria, and target expectations.
 */
export function rateAcademicDifficultyAndGrade(
  title: string,
  notes: string,
  rawPoints?: number | string
): {
  difficulty: number;
  lengthMinutes: number;
  gradeType: string;
  rubricCriteria?: string;
  points?: number;
  suggestedTarget: string;
} {
  const combined = `${title} ${notes}`.toLowerCase();

  // 1. Detect Point Values / Marks
  let detectedPoints: number | undefined;
  if (typeof rawPoints === "number" && !isNaN(rawPoints)) {
    detectedPoints = rawPoints;
  } else if (typeof rawPoints === "string" && rawPoints.trim()) {
    const num = parseFloat(rawPoints.replace(/[^0-9.]/g, ""));
    if (!isNaN(num)) detectedPoints = num;
  }

  if (detectedPoints === undefined) {
    const ptMatch = combined.match(/(\d+(?:\.\d+)?)\s*(?:pts?|points?|marks?|%)/i);
    if (ptMatch) {
      detectedPoints = parseFloat(ptMatch[1]);
    }
  }

  // 2. Detect Rubric Criteria (IB MYP/DP, Cambridge, etc.)
  let rubricCriteria: string | undefined;
  if (/criterion\s*a\b/i.test(combined)) rubricCriteria = "Criterion A: Knowing & Understanding";
  else if (/criterion\s*b\b/i.test(combined)) rubricCriteria = "Criterion B: Inquiring & Designing";
  else if (/criterion\s*c\b/i.test(combined)) rubricCriteria = "Criterion C: Processing & Evaluating";
  else if (/criterion\s*d\b/i.test(combined)) rubricCriteria = "Criterion D: Reflecting & Applying";
  else if (/\bia\b|\binternal assessment\b/i.test(combined)) rubricCriteria = "IB IA Component (20-25% Final Grade)";
  else if (/\bee\b|\bextended essay\b/i.test(combined)) rubricCriteria = "Extended Essay (4,000 words core)";
  else if (/\btok\b|\btheory of knowledge\b/i.test(combined)) rubricCriteria = "TOK Matrix Component";

  // 3. Determine Difficulty & Focus Duration
  // If points are very high (>=70) or explicitly marked major
  if (detectedPoints !== undefined && detectedPoints >= 70) {
    return {
      difficulty: 5,
      lengthMinutes: 150,
      gradeType: `Major Summative (${detectedPoints} pts)`,
      rubricCriteria,
      points: detectedPoints,
      suggestedTarget: "IB Level 7 / 95%+"
    };
  }

  // Check High Stakes Keywords
  for (const kw of HIGH_STAKES_KEYWORDS) {
    if (new RegExp(`\\b${kw}\\b`, "i").test(combined)) {
      return {
        difficulty: 5,
        lengthMinutes: 150,
        gradeType: "High Stakes Core / Summative",
        rubricCriteria,
        points: detectedPoints,
        suggestedTarget: "IB Level 7 / A*"
      };
    }
  }

  // Points 35 - 69 -> Difficulty 4
  if (detectedPoints !== undefined && detectedPoints >= 35) {
    return {
      difficulty: 4,
      lengthMinutes: 90,
      gradeType: `Substantial Assessment (${detectedPoints} pts)`,
      rubricCriteria,
      points: detectedPoints,
      suggestedTarget: "IB Level 6-7 / A"
    };
  }

  // Check Medium-High Keywords
  for (const kw of MEDIUM_HIGH_KEYWORDS) {
    if (new RegExp(`\\b${kw}\\b`, "i").test(combined)) {
      return {
        difficulty: 4,
        lengthMinutes: 90,
        gradeType: "Coursework / Lab Report",
        rubricCriteria,
        points: detectedPoints,
        suggestedTarget: "IB Level 6 / A"
      };
    }
  }

  // Check Low Stakes Keywords
  for (const kw of LOW_STAKES_KEYWORDS) {
    if (new RegExp(`\\b${kw}\\b`, "i").test(combined)) {
      return {
        difficulty: 2,
        lengthMinutes: 25,
        gradeType: "Quick Check-in / Preparation",
        rubricCriteria,
        points: detectedPoints,
        suggestedTarget: "Completion / 100%"
      };
    }
  }

  // Check Medium Keywords
  for (const kw of MEDIUM_KEYWORDS) {
    if (new RegExp(`\\b${kw}\\b`, "i").test(combined)) {
      return {
        difficulty: 3,
        lengthMinutes: 50,
        gradeType: "Formative Assignment",
        rubricCriteria,
        points: detectedPoints,
        suggestedTarget: "IB Level 5-6 / B+"
      };
    }
  }

  // Points <= 10 -> Difficulty 2
  if (detectedPoints !== undefined && detectedPoints <= 10 && detectedPoints > 0) {
    return {
      difficulty: 2,
      lengthMinutes: 30,
      gradeType: `Short Practice (${detectedPoints} pts)`,
      rubricCriteria,
      points: detectedPoints,
      suggestedTarget: "Full Marks / 100%"
    };
  }

  // Standard academic task baseline
  return {
    difficulty: 3,
    lengthMinutes: 45,
    gradeType: detectedPoints ? `Academic Task (${detectedPoints} pts)` : "Standard School Assignment",
    rubricCriteria,
    points: detectedPoints,
    suggestedTarget: "IB Level 5-6 / B"
  };
}

/**
 * Ranks and enriches assignments from any academic crawler.
 * CRITICAL RULE: Assignments with NO DUE DATE are NEVER treated with high priority.
 * Their urgency score is 0, rank score is based solely on modest baseline difficulty (10-50),
 * and they never jump ahead of real upcoming deadlines.
 */
export function rankAndEnrichWebTasks(
  rawList: AcademicTaskDraft[],
  defaultSubject = "Academic Webpage"
): RankedAcademicTask[] {
  const now = Date.now();

  const ranked = rawList
    .filter((t) => {
      if (!t.title || t.title.trim().length < 2) return false;
      const l = t.title.toLowerCase();
      if (l.includes("you have no upcoming tasks")) return false;
      if (/no due date\s*\(\d+\)/i.test(l)) return false;
      if (l.includes("see what’s next") || l.includes("see what's next")) return false;
      return true;
    })
    .map((item) => {
      let cleanTitle = item.title.trim().replace(/^[-*•\d.)\s]+/, "");
      cleanTitle = cleanTitle.replace(/^([a-zA-Z]{2,8})([a-zA-Z]{2,8})\b/, (m, p1, p2) => {
        return p1.toLowerCase() === p2.toLowerCase() ? p2 : m;
      });
      cleanTitle = cleanTitle.replace(/^([a-zA-Z]{2,8})\s+([a-zA-Z]{2,8})\b/, (m, p1, p2) => {
        return p1.toLowerCase() === p2.toLowerCase() ? p2 : m;
      });

      let cleanSubject = item.subject?.trim() || defaultSubject;
      if (/^(ib|my)$/i.test(cleanSubject)) {
        cleanSubject = "IB MYP";
      }

      const { difficulty, lengthMinutes, gradeType, rubricCriteria, points, suggestedTarget } =
        rateAcademicDifficultyAndGrade(cleanTitle, item.notes || "", item.points);

      // Check if task explicitly has no due date or empty due date
      const isExplicitNoDue =
        Boolean(item.noDueDate) ||
        !item.due ||
        /no due date|no deadline|undated|none/i.test(item.due || "") ||
        /no due date|no deadline/i.test(item.notes || "");

      let dueDate: Date | null = null;
      let hasValidDueDate = false;

      if (!isExplicitNoDue && item.due) {
        const parsed = new Date(item.due);
        if (!isNaN(parsed.getTime())) {
          dueDate = parsed;
          hasValidDueDate = true;
        }
      }

      let rankScore = 0;
      let urgencyLabel = "Normal Current";

      if (!hasValidDueDate) {
        // ASSIGNMENTS WITH NO DUE DATE:
        // Priority is NOT high! Urgency score is 0.
        // Rank score is purely modest difficulty weight (10 - 50 max).
        // It stays in the flexible / backlog pool and NEVER outranks real deadlines.
        rankScore = difficulty * 10;
        urgencyLabel = "No Due Date";
      } else {
        const diffMs = dueDate!.getTime() - now;
        const daysLeft = diffMs / (1000 * 60 * 60 * 24);

        if (daysLeft < 0) {
          // Overdue task
          rankScore = 200 + difficulty * 10;
          urgencyLabel = "Overdue";
        } else if (daysLeft <= 1) {
          // Due in 24 hours
          rankScore = 150 + difficulty * 10 + Math.round((1 - Math.max(0, daysLeft)) * 20);
          urgencyLabel = "Critical: Due within 24h";
        } else if (daysLeft <= 3) {
          // Due soon
          rankScore = 100 + difficulty * 10;
          urgencyLabel = "Due Soon (Next 3 Days)";
        } else if (daysLeft <= 7) {
          // Due this week
          rankScore = 60 + difficulty * 8;
          urgencyLabel = "Upcoming This Week";
        } else {
          // Scheduled ahead
          rankScore = 20 + difficulty * 5;
          urgencyLabel = "Scheduled Ahead";
        }
      }

      const task: RankedAcademicTask = {
        id: uid("task"),
        title: cleanTitle,
        subject: cleanSubject,
        due: hasValidDueDate && dueDate ? dueDate.toISOString() : "",
        noDueDate: !hasValidDueDate,
        difficulty,
        lengthMinutes,
        source: "lms",
        notes: item.notes || `Imported from academic webpage (${defaultSubject})`,
        done: Boolean(item.done),
        points: points || item.points,
        gradeType,
        rubricCriterion: rubricCriteria || item.rubricCriterion,
        targetGrade: suggestedTarget,
        rankScore,
        urgencyLabel
      };

      return task;
    });

  // Sort descending: highest rankScore first (Overdue & Critical -> Due Soon -> Scheduled Ahead -> No Due Date)
  return ranked.sort((a, b) => b.rankScore - a.rankScore);
}

/**
 * In-browser Universal Academic Crawler Script.
 * Injected into the active webview in Study Passage.
 * Crawls Google Classroom, Toddle, Canvas LMS, ManageBac, and any permitted webpage.
 */
export const UNIVERSAL_CRAWLER_SCRIPT = `
(async function() {
  const results = [];
  const seen = new Set();

  function clean(str) {
    return (str || '').replace(/\\s+/g, ' ').trim();
  }

  function add(title, subject, due, noDueDate, points, notes, done) {
    if (!title || typeof title !== 'string') return;
    let cleanTitle = clean(title).replace(/^[-*•\\d.)\\s]+/, '');
    if (cleanTitle.length < 3 || cleanTitle.length > 200) return;
    if (/^(you have no upcoming tasks|no due date \\(\\d+\\)|see what['’]s next|quick task\\b)/i.test(cleanTitle)) return;
    cleanTitle = cleanTitle.replace(/^([a-zA-Z]{2,8})([a-zA-Z]{2,8})\\b/, function(m, p1, p2) {
      return p1.toLowerCase() === p2.toLowerCase() ? p2 : m;
    });
    cleanTitle = cleanTitle.replace(/^([a-zA-Z]{2,8})\\s+([a-zA-Z]{2,8})\\b/, function(m, p1, p2) {
      return p1.toLowerCase() === p2.toLowerCase() ? p2 : m;
    });

    let cleanSub = clean(subject);
    if (/^(ib|my)$/i.test(cleanSub)) {
      cleanSub = "IB MYP";
    }
    
    const key = cleanTitle.toLowerCase() + "::" + cleanSub.toLowerCase() + "::" + (due || "");
    if (seen.has(key)) return;
    seen.add(key);

    results.push({
      title: cleanTitle,
      subject: cleanSub || document.title.split(/[-–|]/)[0]?.trim() || "Webpage",
      due: due || null,
      noDueDate: Boolean(noDueDate),
      points: points || null,
      notes: clean(notes) || "",
      done: Boolean(done)
    });
  }

  const hostname = window.location.hostname.toLowerCase();
  const currentYear = new Date().getFullYear();

  // Helper to parse dates from text
  function parseDateFromText(text) {
    if (!text) return { due: null, noDueDate: true };
    const t = text.toLowerCase();

    if (/\\bno due date\\b|\\bno deadline\\b|\\bundated\\b/i.test(t) && !/\\(\\d+\\)/.test(t)) {
      return { due: null, noDueDate: true };
    }

    const now = new Date();

    if (/\\btomorrow\\b/i.test(t)) {
      const d = new Date(now);
      d.setDate(d.getDate() + 1);
      const timeMatch = t.match(/(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)/i);
      if (timeMatch) {
        let h = parseInt(timeMatch[1], 10);
        const m = parseInt(timeMatch[2] || "0", 10);
        if (timeMatch[3].toLowerCase() === "pm" && h < 12) h += 12;
        if (timeMatch[3].toLowerCase() === "am" && h === 12) h = 0;
        d.setHours(h, m, 0, 0);
      } else {
        d.setHours(23, 59, 0, 0);
      }
      return { due: d.toISOString(), noDueDate: false };
    }

    if (/\\btoday\\b/i.test(t)) {
      const d = new Date(now);
      const timeMatch = t.match(/(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)/i);
      if (timeMatch) {
        let h = parseInt(timeMatch[1], 10);
        const m = parseInt(timeMatch[2] || "0", 10);
        if (timeMatch[3].toLowerCase() === "pm" && h < 12) h += 12;
        if (timeMatch[3].toLowerCase() === "am" && h === 12) h = 0;
        d.setHours(h, m, 0, 0);
      } else {
        d.setHours(23, 59, 0, 0);
      }
      return { due: d.toISOString(), noDueDate: false };
    }

    if (/\\byesterday\\b/i.test(t)) {
      const d = new Date(now);
      d.setDate(d.getDate() - 1);
      d.setHours(23, 59, 0, 0);
      return { due: d.toISOString(), noDueDate: false };
    }

    // Extract date substring directly from anywhere in text (e.g., "26 Nov, 12:45 pm", "Nov 26, 2026", "2026-11-26")
    const months = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*";
    const timePart = "(?:[,\\\\s]+\\\\d{1,2}(?::\\\\d{2})?\\\\s*(?:am|pm))?";
    const dmyRegex = new RegExp("(\\\\d{1,2}\\\\s+" + months + "(?:[,\\\\s]+20\\\\d{2})?" + timePart + ")", "i");
    const mdyRegex = new RegExp("(" + months + "\\\\s+\\\\d{1,2}(?:[,\\\\s]+20\\\\d{2})?" + timePart + ")", "i");
    const isoRegex = /(\\d{4}-\\d{2}-\\d{2}(?:[T\\s]\\d{2}:\\d{2}(?::\\d{2})?)?)/;
    const dueRegex = /due(?:\\s+date|\\s+on|\\s+by)?[:\\s]+([A-Za-z0-9,.:\\- ]+?(?:am|pm)?)/i;

    const m1 = text.match(dmyRegex);
    const m2 = text.match(mdyRegex);
    const m3 = text.match(isoRegex);
    const m4 = text.match(dueRegex);

    let candidate = (m1 && m1[1]) || (m2 && m2[1]) || (m3 && m3[1]) || (m4 && m4[1]) || "";
    if (!candidate && text.length < 40 && (new RegExp(months, "i").test(text) || /\d{1,4}[\/\-]\d{1,2}/.test(text))) {
      candidate = text;
    }
    if (!candidate) return { due: null, noDueDate: true };

    try {
      candidate = candidate.replace(/,/g, " ").replace(/\\s+/g, " ").trim();
      if (!candidate.match(/20\\d{2}/) && candidate.match(/[A-Za-z]+\\s+\\d{1,2}|\\d{1,2}\\s+[A-Za-z]+/)) {
        const timeIdx = candidate.search(/\\b\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)\\b/i);
        if (timeIdx > 0) {
          candidate = candidate.slice(0, timeIdx).trim() + " " + currentYear + " " + candidate.slice(timeIdx).trim();
        } else {
          candidate = candidate + " " + currentYear;
        }
      }
      const parsed = new Date(candidate);
      if (!isNaN(parsed.getTime())) {
        return { due: parsed.toISOString(), noDueDate: false };
      }
    } catch (e) {}

    return { due: null, noDueDate: true };
  }

  // 1. Google Classroom Extractor
  if (hostname.includes("classroom.google.com")) {
    try {
      // Find coursework elements, stream items, or assignment cards
      const items = document.querySelectorAll(
        '[data-stream-item-id], [data-assignment-id], [role="listitem"], .as3vBf, [jsaction*="assignment"], article'
      );
      items.forEach(el => {
        const text = el.innerText || "";
        if (text.length < 10) return;

        const titleEl = el.querySelector('h2, h3, h4, [class*="title"], [class*="Title"], .YVvGBb');
        const title = titleEl ? titleEl.textContent : text.split('\\n')[0];

        const dateParsed = parseDateFromText(text);

        // Find points
        const ptMatch = text.match(/(\\d+)\\s*points?/i);
        const points = ptMatch ? parseInt(ptMatch[1], 10) : null;

        const isDone = /turned in|graded|submitted|done/i.test(text);
        const subject = document.title.split(/[-–|]/)[0]?.trim() || "Google Classroom";

        if (title && title.trim().length > 3) {
          add(title, subject, dateParsed.due, dateParsed.noDueDate, points, text.slice(0, 300), isDone);
        }
      });
    } catch (e) {}
  }

  // 2. Toddle LMS Extractor
  if (hostname.includes("toddle") || hostname.includes("toddleapp")) {
    try {
      // Inspect localStorage for task data
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        const val = localStorage.getItem(key);
        if (val && (val.includes("task") || val.includes("assignment") || val.includes("submission"))) {
          try {
            const parsed = JSON.parse(val);
            function findToddleTasks(obj, depth) {
              if (!obj || depth > 4) return;
              if (Array.isArray(obj)) {
                for (const item of obj) {
                  if (item && typeof item === 'object') {
                    const title = item.title || item.name || item.taskName || item.assignmentName;
                    const subject = item.subject || item.className || item.courseName || item.subjectName;
                    const due = item.due || item.dueDate || item.deadline || item.submissionDate;
                    const notes = item.description || item.instructions || "";
                    const done = item.status === "completed" || item.status === "turned_in" || item.submitted === true;
                    if (title && typeof title === 'string' && (due || subject || item.id)) {
                      let dateParsed = { due: null, noDueDate: true };
                      if (typeof due === 'number' && !isNaN(due)) {
                        const d = new Date(due > 1e12 ? due : due * 1000);
                        if (!isNaN(d.getTime())) dateParsed = { due: d.toISOString(), noDueDate: false };
                      } else {
                        dateParsed = parseDateFromText(String(due || ""));
                      }
                      add(title, typeof subject === 'string' ? subject : "", dateParsed.due, dateParsed.noDueDate, null, typeof notes === 'string' ? notes : "", done);
                    }
                    findToddleTasks(item, depth + 1);
                  }
                }
              } else if (typeof obj === 'object') {
                for (const k of Object.keys(obj)) {
                  findToddleTasks(obj[k], depth + 1);
                }
              }
            }
            findToddleTasks(parsed, 0);
          } catch (e) {}
        }
      }

      // Helper to parse a single Toddle task row's text
      function parseToddleRowText(rawText) {
        const lines = (rawText || "").split('\\n').map(l => clean(l)).filter(Boolean);
        if (lines.length === 0) return null;

        const isChrome = (l) =>
          /^(QT|AT|SA|FA|AS|HW|WS|Quick task|Worksheet|Assignment|Assessment|Task|Homework|View all|See what['’]s next|Assignments and deadlines|Submitted|Turned in|Graded|Overdue|Upcoming|Not submitted|Due on|Status|Submission pending|Next week|This week|Later)$/i.test(l) ||
          /^(Upcoming|Overdue|No due date|Not submitted)\\s*\\(\\d+\\)$/i.test(l);

        const isDateLine = (l) => {
          if (l.length > 40) return false;
          return /\\b(?:\\d{1,2}\\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\\s+\\d{1,2}|today|tomorrow|yesterday|no due date)\\b/i.test(l);
        };

        const isSubjectLine = (l) =>
          /\\b(IB|MYP|DP|PYP|IGCSE|Risktakers)\\b|\\(MYP\\s*\\d+\\)/i.test(l);

        let dateText = "";
        const contentLines = [];
        for (const l of lines) {
          if (isChrome(l)) continue;
          if (!dateText && isDateLine(l)) {
            dateText = l;
            continue;
          }
          contentLines.push(l);
        }

        if (contentLines.length === 0) return null;

        let title = contentLines[0];
        let subject = "Toddle Class";

        if (contentLines.length >= 2) {
          const subIdx = contentLines.findIndex((l, idx) => idx > 0 && isSubjectLine(l));
          if (subIdx !== -1) {
            subject = contentLines[subIdx];
            title = contentLines.find((_, idx) => idx !== subIdx) || contentLines[0];
          } else {
            // If first line looks like a course name and second doesn't, swap
            if (isSubjectLine(contentLines[0]) && !isSubjectLine(contentLines[1])) {
              subject = contentLines[0];
              title = contentLines[1];
            } else {
              subject = contentLines[1];
            }
          }
        }

        const dateParsed = parseDateFromText(dateText || rawText);
        const isDone = /\\b(submitted|turned in|completed|done|graded)\\b/i.test(rawText);
        return { title, subject, dateParsed, isDone };
      }

      // 2a. Date-anchored & Badge-anchored DOM row discovery (works with obfuscated React/styled-components classes)
      function scanToddleDom() {
        const dateOrBadgeRegex = /\\b(?:\\d{1,2}\\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\s+\\d{1,2}|today|tomorrow|yesterday)\\b|^(?:QT|AT|SA|FA|WS|Quick task)$/i;
        const seenRows = new Set();
        const allLeaves = document.querySelectorAll('div, span, p, time, td');

        allLeaves.forEach(el => {
          if (el.children.length > 2) return;
          const txt = clean(el.textContent || "");
          if (!txt || txt.length > 42) return;
          if (/^(Upcoming|Overdue|No due date|Not submitted)\\s*\\(\\d+\\)$/i.test(txt)) return;
          if (!dateOrBadgeRegex.test(txt)) return;

          // Walk up 1 to 4 levels to find the enclosing single-task row
          let row = el.parentElement;
          let bestRow = null;
          for (let up = 0; up < 4 && row; up++) {
            const rowText = (row.innerText || "").trim();
            if (rowText.length >= 15 && rowText.length <= 320) {
              if (!/Assignments and deadlines/i.test(rowText) && !/Upcoming\\s*\\(\\d+\\)/i.test(rowText)) {
                bestRow = row;
              }
            } else if (rowText.length > 320) {
              break;
            }
            row = row.parentElement;
          }

          if (bestRow && !seenRows.has(bestRow)) {
            seenRows.add(bestRow);
            const rowText = (bestRow.innerText || bestRow.textContent || "").trim();
            const parsedRow = parseToddleRowText(rowText);
            if (parsedRow && parsedRow.title && parsedRow.title.length > 3) {
              add(
                parsedRow.title,
                parsedRow.subject,
                parsedRow.dateParsed.due,
                parsedRow.dateParsed.noDueDate,
                null,
                rowText.slice(0, 300),
                parsedRow.isDone
              );
            }
          }
        });
      }

      scanToddleDom();

      // Auto-switch across Toddle sidebar tabs (Upcoming, Overdue, No due date) to import all at once
      const tabEls = Array.from(document.querySelectorAll('div, button, a, li, span')).filter((el) => {
        if (el.children.length > 3) return false;
        const t = clean(el.textContent || "");
        return /^(Upcoming|Overdue|No due date)\\s*\\(\\d+\\)$/i.test(t) || /^(Upcoming|Overdue|No due date)\\s+\\d+$/i.test(t);
      });
      if (tabEls.length > 1) {
        for (const tab of tabEls) {
          try {
            tab.click();
            await new Promise((r) => setTimeout(r, 400));
            scanToddleDom();
          } catch (e) {}
        }
        try {
          tabEls[0].click();
        } catch (e) {}
      }

      // 2b. Classic DOM cards in Toddle (if any matched)
      const cards = document.querySelectorAll(
        '[data-testid*="task"], [data-testid*="assignment"], [class*="TaskCard"], [class*="taskCard"], [class*="task-card"], [class*="AssignmentCard"], [class*="assignmentCard"], .assignment-item, li[class*="task"], [class*="agenda"]'
      );
      cards.forEach(card => {
        const text = card.innerText || "";
        if (text.length < 10 || text.length > 400) return;

        const parsedRow = parseToddleRowText(text);
        if (parsedRow && parsedRow.title && parsedRow.title.length > 3) {
          add(parsedRow.title, parsedRow.subject, parsedRow.dateParsed.due, parsedRow.dateParsed.noDueDate, null, text.slice(0, 300), parsedRow.isDone);
          return;
        }

        const titleEl = card.querySelector('h2, h3, h4, h5, [class*="title"], [class*="Title"], [data-testid*="title"]');
        const subjectEl = card.querySelector('[class*="subject"], [class*="Subject"], [class*="class"], [data-testid*="class"], [data-testid*="subject"]');
        const dueEl = card.querySelector('[class*="due"], [class*="Due"], [data-testid*="due"], [class*="date"]');

        const title = titleEl ? titleEl.textContent : text.split('\\n')[0];
        const subject = subjectEl ? subjectEl.textContent : "Toddle Class";
        const dateParsed = parseDateFromText(dueEl ? dueEl.textContent : text);
        const isDone = /submitted|turned in|completed|done|graded/i.test(text);

        if (title && title.trim().length > 3) {
          add(title, subject, dateParsed.due, dateParsed.noDueDate, null, text.slice(0, 300), isDone);
        }
      });
    } catch (e) {}
  }

  // 3. Canvas LMS Extractor
  if (hostname.includes("instructure.com") || hostname.includes("canvas")) {
    try {
      const items = document.querySelectorAll('.assignment, .ig-row, .todo-list-item, [class*="PlannerApp"] li, .event-list li');
      items.forEach(el => {
        const text = el.innerText || "";
        const titleEl = el.querySelector('.ig-title, .title, a[href*="assignments"]');
        const title = titleEl ? titleEl.textContent : text.split('\\n')[0];
        const dateParsed = parseDateFromText(text);
        const ptMatch = text.match(/(\\d+)\\s*(?:pts|points)/i);
        const points = ptMatch ? parseInt(ptMatch[1], 10) : null;
        const isDone = /submitted|graded|done/i.test(text);

        if (title && title.trim().length > 3) {
          add(title, "Canvas Course", dateParsed.due, dateParsed.noDueDate, points, text.slice(0, 300), isDone);
        }
      });
    } catch (e) {}
  }

  // 4. ManageBac Extractor
  if (hostname.includes("managebac")) {
    try {
      const items = document.querySelectorAll('.task-node, .deadline, .assignment-item, tr[class*="task"], li[class*="task"]');
      items.forEach(el => {
        const text = el.innerText || "";
        const titleEl = el.querySelector('a, h4, .title');
        const title = titleEl ? titleEl.textContent : text.split('\\n')[0];
        const dateParsed = parseDateFromText(text);
        if (title && title.trim().length > 3) {
          add(title, "ManageBac", dateParsed.due, dateParsed.noDueDate, null, text.slice(0, 300), false);
        }
      });
    } catch (e) {}
  }

  // 5. Universal Fallback for ANY webpage with permission
  // Look for headings, cards, lists, tables with "Due", "Deadline", "Assignment", "Homework", or a recognizable date
  if (results.length < 3) {
    try {
      const candidates = document.querySelectorAll('article, section, .card, [class*="card"], li, tr, [role="listitem"]');
      candidates.forEach(el => {
        const text = el.innerText || "";
        if (text.length < 15 || text.length > 600) return;

        const dateParsed = parseDateFromText(text);
        const hasKeyword = /due|deadline|assignment|homework|worksheet|assessment|project|exam|quiz|submission|reading|activity|task|lab|essay/i.test(text);
        if (!hasKeyword && dateParsed.noDueDate) return;

        const lines = text.split('\\n').map(l => clean(l)).filter(l => l.length > 2 && !/^(QT|AT|SA|FA|Quick task)$/i.test(l));
        if (lines.length === 0) return;

        const title = lines[0];
        if (title.length < 4 || title.length > 120) return;

        const ptMatch = text.match(/(\\d+)\\s*(?:pts?|points?|marks?)/i);
        const points = ptMatch ? parseInt(ptMatch[1], 10) : null;
        const isDone = /submitted|turned in|completed|done/i.test(text);

        add(title, document.title.split(/[-–|]/)[0]?.trim() || "Webpage", dateParsed.due, dateParsed.noDueDate, points, text.slice(0, 300), isDone);
      });
    } catch (e) {}
  }

  return {
    url: window.location.href,
    hostname: window.location.hostname,
    title: document.title,
    tasksCount: results.length,
    tasks: results
  };
})();
`;
