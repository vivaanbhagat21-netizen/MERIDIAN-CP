import type { Pattern, RevisionFile } from "../types";

type Section = {
  title: string;
  marks: number;
  questions: number;
  type: string;
  commandTerms: string[];
  structure: string[];
  choose?: number;
};

function keywords(text: string) {
  const stop = new Set(
    "the a an and or to of in on for with from that this these those is are was were be been being as at by it its you your we our they them their into about over after before not but if then than so very more most also can could should would will just have has had do does did using use used".split(
      " "
    )
  );
  const counts = new Map<string, number>();
  for (const raw of text.toLowerCase().match(/[a-z][a-z\-]{3,}/g) || []) {
    if (stop.has(raw)) continue;
    counts.set(raw, (counts.get(raw) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([word]) => word);
}

function parsePattern(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const title = lines.find((l) => l.startsWith("# "))?.slice(2) || "Examination";
  const meta: Record<string, string> = {};
  for (const line of lines) {
    const m = line.match(/^(program|durationMinutes|totalMarks):\s*(.+)$/);
    if (m) meta[m[1]] = m[2].trim();
  }
  const chunks = markdown.split(/^## /m).slice(1);
  const sections: Section[] = chunks.map((chunk) => {
    const [head, ...rest] = chunk.split(/\r?\n/);
    const body = rest.join("\n");
    const pick = (key: string) => body.match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1]?.trim();
    const structure = [...body.matchAll(/^\s*-\s+(.+)$/gm)].map((m) => m[1]);
    return {
      title: head.trim(),
      marks: Number(pick("marks") || 10),
      questions: Number(pick("questions") || 1),
      type: pick("type") || "extended",
      commandTerms: (pick("commandTerms") || "explain").split(",").map((s) => s.trim()),
      structure,
      choose: pick("choose") ? Number(pick("choose")) : undefined
    };
  });
  return {
    title,
    program: meta.program || "School",
    durationMinutes: Number(meta.durationMinutes || 90),
    totalMarks: Number(meta.totalMarks || 40),
    sections
  };
}

function sentenceFrom(term: string, concept: string, index: number) {
  const stems = [
    `${term} how ${concept} operates in a closed school system.`,
    `To what extent does ${concept} shape outcomes for a named community?`,
    `Using your notes, ${term.toLowerCase()} a method that tests ${concept}.`,
    `Compare ${concept} with a contrasting model and ${term.toLowerCase()} which is more reliable.`,
    `A stimulus describes a failure linked to ${concept}. ${term} the cause and propose a correction.`
  ];
  return stems[index % stems.length];
}

export function generatePaper(pattern: Pattern, files: RevisionFile[], curriculumNotes: string, studentName: string) {
  const parsed = parsePattern(pattern.markdown);
  const corpus = [curriculumNotes, ...files.map((f) => `${f.name}\n${f.extracted || ""}`)].join("\n");
  const ideas = keywords(corpus);
  const pool = ideas.length ? ideas : ["equilibrium", "perspective", "evidence", "systems", "identity", "change"];
  let qn = 1;
  const sectionHtml = parsed.sections
    .map((section) => {
      const count = Math.max(1, section.questions);
      const items = Array.from({ length: count }, (_, i) => {
        const concept = pool[(qn + i) % pool.length];
        const term = section.commandTerms[i % section.commandTerms.length];
        const prompt = sentenceFrom(term, concept, qn + i);
        const scaffold = section.structure.map((s) => `<li>${s}</li>`).join("");
        const n = qn + i;
        return `<article class="q"><h4>Question ${n} · ${section.marks / count} marks</h4><p>${prompt}</p><ol class="hint">${scaffold}</ol></article>`;
      }).join("");
      qn += count;
      const choose = section.choose ? `<p class="choose">Answer ${section.choose} of ${count} questions.</p>` : "";
      return `<section><h3>${section.title} · ${section.marks} marks</h3>${choose}${items}</section>`;
    })
    .join("");

  const sources = files.length
    ? files.map((f) => f.name).join(", ")
    : "curriculum outline only";

  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${parsed.title}</title>
<style>
  body{font-family:Georgia,serif;max-width:820px;margin:40px auto;color:#102033;line-height:1.45}
  header{border-bottom:3px double #1b4d73;padding-bottom:12px;margin-bottom:24px}
  h1{font-size:28px;margin:0}
  .meta{display:flex;gap:18px;font-size:13px;letter-spacing:.04em;text-transform:uppercase}
  .q{border:1px solid #d7e6f2;padding:14px 16px;margin:12px 0;background:#f7fbfe}
  .hint{color:#4d6478;font-size:14px}
  .choose{font-style:italic}
  footer{margin-top:28px;font-size:12px;color:#667}
</style></head>
<body>
<header>
  <p class="meta"><span>${parsed.program}</span><span>${parsed.durationMinutes} minutes</span><span>${parsed.totalMarks} marks</span></p>
  <h1>${parsed.title}</h1>
  <p>Candidate: ${studentName || "Student"} · Sources read: ${sources}</p>
</header>
${sectionHtml}
<footer>Generated by Meredian Revision from the school's paper-pattern file. This is a practice paper, not a live examination.</footer>
</body></html>`;
}
