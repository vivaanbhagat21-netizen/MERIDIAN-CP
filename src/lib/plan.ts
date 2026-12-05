import type { Curriculum, Task } from "../types";
import { uid } from "./dates";
import { rateAcademicDifficultyAndGrade } from "./webCrawler";

export function rescheduleFromCurriculum(curriculum: Curriculum, existing: Task[]): Task[] {
  const kept = existing.filter((t) => t.source !== "revision");
  const planned: Task[] = [];
  for (const exam of curriculum.exams || []) {
    const examDate = new Date(exam.date);
    if (Number.isNaN(examDate.getTime())) continue;
    const units = (curriculum.notes || "")
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l && l.toLowerCase().includes(exam.subject.toLowerCase().slice(0, 4)));
    const blocks = Math.max(3, Math.min(8, units.length || 4));
    for (let i = 0; i < blocks; i += 1) {
      const when = new Date(examDate);
      const daysBack = 2 + i * 2;
      when.setDate(when.getDate() - daysBack);
      when.setHours(17, 0, 0, 0);
      const unit = units[i % Math.max(units.length, 1)] || `${exam.subject} core review`;
      planned.push({
        id: uid("rev"),
        title: `Revision · ${exam.title}: ${unit.slice(0, 72)}`,
        subject: exam.subject,
        due: when.toISOString(),
        difficulty: Math.min(5, 2 + Math.ceil((blocks - i) / 2)),
        lengthMinutes: 50 + (blocks - i) * 10,
        source: "revision",
        notes: `Auto-scheduled from exam date ${exam.date}. Heavier blocks sit earlier.`,
        done: false
      });
    }
  }
  return [...kept, ...planned];
}

export function parseIcs(text: string): Partial<Task>[] {
  const events = text.split("BEGIN:VEVENT").slice(1);
  return events.map((chunk) => {
    const grab = (key: string) => chunk.match(new RegExp(`${key}[:;][^\\n]*`))?.[0]?.split(/[:]/).slice(1).join(":").trim();
    const stamp = grab("DTSTART")?.replace(/[^0-9]/g, "") || "";
    const due =
      stamp.length >= 8
        ? `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(8, 10) || "16"}:${stamp.slice(10, 12) || "00"}:00`
        : "";
    const title = grab("SUMMARY") || "Imported event";
    const notes = grab("DESCRIPTION") || "";
    const { difficulty, lengthMinutes, points, rubricCriteria } = rateAcademicDifficultyAndGrade(title, notes);

    return {
      title,
      notes,
      due: due || "",
      noDueDate: !due,
      difficulty,
      lengthMinutes,
      points,
      rubricCriterion: rubricCriteria,
      source: "lms" as const
    };
  });
}

export function parseCsv(text: string): Partial<Task>[] {
  const [head, ...rows] = text.split(/\r?\n/).filter(Boolean);
  if (!head) return [];
  const cols = head.split(",").map((c) => c.trim().toLowerCase());
  return rows.map((row) => {
    const parts = row.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const get = (name: string) => parts[cols.indexOf(name)] || "";
    const title = get("title") || get("assignment") || parts[0];
    const notes = get("notes") || get("description") || "";
    const dueStr = get("due") || get("deadline") || "";
    let validDue = "";
    if (dueStr) {
      const d = new Date(dueStr);
      if (!isNaN(d.getTime())) validDue = d.toISOString();
    }
    const { difficulty, lengthMinutes, points, rubricCriteria } = rateAcademicDifficultyAndGrade(title, notes);

    return {
      title,
      subject: get("subject") || get("course") || "General",
      due: validDue,
      noDueDate: !validDue,
      difficulty,
      lengthMinutes,
      points,
      rubricCriterion: rubricCriteria,
      notes,
      source: "lms" as const
    };
  });
}

export function parseGmailText(text: string): Partial<Task>[] {
  const tasks: Partial<Task>[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  
  const dueRegex = /(?:due|deadline|by)[:\s]+([A-Za-z0-9,.\- ]+?(?:at\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?)?)/i;
  
  for (const line of lines) {
    if (line.length < 5) continue;
    const dueMatch = line.match(dueRegex);
    let title = line;
    let due: string | undefined;
    let subject = "School Gmail";

    const bracketMatch = line.match(/^\[(.*?)\]\s*(.*)$/);
    if (bracketMatch) {
      subject = bracketMatch[1].trim();
      title = bracketMatch[2].trim();
    } else if (line.includes(" - ")) {
      const parts = line.split(" - ");
      if (parts.length >= 2 && parts[0].length < 25) {
        subject = parts[0].replace(/^[-*•\s]+/, "").trim();
        title = parts.slice(1).join(" - ").trim();
      }
    } else if (line.includes(": ")) {
      const parts = line.split(": ");
      if (parts[0].toLowerCase().includes("assignment") || parts[0].toLowerCase().includes("homework") || parts[0].toLowerCase().includes("due")) {
        title = parts.slice(1).join(": ");
      }
    }

    if (dueMatch) {
      const parsedDate = new Date(dueMatch[1].trim());
      if (!Number.isNaN(parsedDate.getTime())) {
        due = parsedDate.toISOString();
      }
      title = title.replace(dueRegex, "").replace(/[-–—]\s*$/, "").trim();
    }

    title = title.replace(/^[-*•\d.)\s]+/, "").trim();

    if (title) {
      const { difficulty, lengthMinutes, points, rubricCriteria, gradeType, suggestedTarget } =
        rateAcademicDifficultyAndGrade(title, line);

      tasks.push({
        title: title.slice(0, 90),
        subject: subject.slice(0, 40),
        due: due || "",
        noDueDate: !due,
        source: "gmail" as const,
        notes: `Imported from School Gmail / Classroom: "${line}"`,
        difficulty,
        lengthMinutes,
        points,
        rubricCriterion: rubricCriteria,
        targetGrade: suggestedTarget,
        gradeType
      });
    }
  }

  if (tasks.length === 0 && text.trim().length > 0) {
    const subjectMatch = text.match(/(?:subject|re)[:\s]+([^\n]+)/i);
    const dueMatch = text.match(dueRegex);
    let due: string | undefined;
    if (dueMatch) {
      const d = new Date(dueMatch[1].trim());
      if (!Number.isNaN(d.getTime())) due = d.toISOString();
    }
    const title = subjectMatch ? subjectMatch[1].trim() : text.slice(0, 60);
    const { difficulty, lengthMinutes, points, rubricCriteria, gradeType, suggestedTarget } =
      rateAcademicDifficultyAndGrade(title, text);

    tasks.push({
      title,
      subject: "School Gmail",
      due: due || "",
      noDueDate: !due,
      source: "gmail" as const,
      notes: text.slice(0, 500),
      difficulty,
      lengthMinutes,
      points,
      rubricCriterion: rubricCriteria,
      targetGrade: suggestedTarget,
      gradeType
    });
  }

  return tasks;
}
