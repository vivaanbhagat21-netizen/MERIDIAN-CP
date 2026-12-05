export type ThemeId =
  | "abyss-current"
  | "campus-daylight"
  | "forest-chalkboard"
  | "cobalt-dusk"
  | "warm-sand"
  | "graphite-mono";

export type User = {
  id: string;
  name: string;
  email: string;
  schoolGmail?: string;
  school: string;
};

export type Task = {
  id: string;
  title: string;
  subject: string;
  due: string;
  noDueDate?: boolean;
  difficulty: number;
  lengthMinutes: number;
  source: "lms" | "personal" | "download" | "revision" | "gmail";
  notes: string;
  done: boolean;
  points?: number | string;
  gradeType?: string;
  rubricCriterion?: string;
  targetGrade?: string;
  status?: string;
  remindersSent?: string[];
};

export type Credential = {
  id: string;
  lms: string;
  portalUrl: string;
  email: string;
  password: string;
  label: string;
};

export type RevisionFile = {
  id: string;
  name: string;
  size: number;
  extracted?: string;
  uploadedAt: string;
};

export type Exam = {
  id: string;
  subject: string;
  title: string;
  date: string;
};

export type Curriculum = {
  notes: string;
  subjects: string[];
  exams: Exam[];
};

export type PaperRecord = {
  id: string;
  title: string;
  createdAt: string;
  html: string;
};

export type Workspace = {
  tasks: Task[];
  curriculum: Curriculum;
  lms: { provider: string; portalUrl: string };
  files: RevisionFile[];
  papers: PaperRecord[];
  crawlPermissions?: string[];
  uiDensity?: "spacious" | "compact" | "extra-spacious";
  uiAmbiance?: "cosmic" | "minimal" | "mesh";
};

export type Pattern = {
  id: string;
  title: string;
  markdown: string;
};

export const LMS_OPTIONS = [
  { id: "school-gmail", name: "School Gmail (Google Workspace)", url: "https://mail.google.com" },
  { id: "classroom", name: "Google Classroom", url: "https://classroom.google.com" },
  { id: "toddle", name: "Toddle", url: "https://web.toddleapp.com" },
  { id: "managebac", name: "ManageBac", url: "https://www.managebac.com" },
  { id: "teams", name: "Microsoft Teams", url: "https://teams.microsoft.com" },
  { id: "canvas", name: "Canvas LMS", url: "https://canvas.instructure.com" },
  { id: "schoology", name: "Schoology", url: "https://app.schoology.com" },
  { id: "custom", name: "Custom school portal", url: "https://" }
];

export const STUDY_PASSAGES = [
  { name: "School Gmail", url: "https://mail.google.com" },
  { name: "Classroom", url: "https://classroom.google.com" },
  { name: "Toddle", url: "https://web.toddleapp.com" },
  { name: "ManageBac", url: "https://www.managebac.com" },
  { name: "Canvas", url: "https://canvas.instructure.com" },
  { name: "Drive", url: "https://drive.google.com" },
  { name: "Calendar", url: "https://calendar.google.com" },
  { name: "Khan Academy", url: "https://www.khanacademy.org" },
  { name: "Desmos", url: "https://www.desmos.com/calculator" },
  { name: "GeoGebra", url: "https://www.geogebra.org" },
  { name: "Purdue OWL", url: "https://owl.purdue.edu" },
  { name: "Britannica", url: "https://www.britannica.com" }
];

export const THEMES: {
  id: ThemeId;
  name: string;
  line: string;
  type: "dark" | "light";
  swatches: [string, string, string];
}[] = [
  {
    id: "abyss-current",
    name: "Abyss Current",
    line: "Deep navy ocean with crisp cyan accents",
    type: "dark",
    swatches: ["#03111f", "#0a2d4b", "#3ec6e0"]
  },
  {
    id: "campus-daylight",
    name: "Campus Daylight",
    line: "Clean off-white paper with crisp royal blue accents",
    type: "light",
    swatches: ["#f8fafc", "#e2e8f0", "#2563eb"]
  },
  {
    id: "forest-chalkboard",
    name: "Forest Chalkboard",
    line: "Calm pine-green slate with warm sage and cream text",
    type: "dark",
    swatches: ["#0b1914", "#152b23", "#4ade80"]
  },
  {
    id: "cobalt-dusk",
    name: "Cobalt Dusk",
    line: "Smooth midnight indigo with soft sky-blue highlights",
    type: "dark",
    swatches: ["#0c1222", "#172038", "#60a5fa"]
  },
  {
    id: "warm-sand",
    name: "Warm Sand",
    line: "Soft oatmeal cream with terracotta accents for glare-free reading",
    type: "light",
    swatches: ["#faf6ef", "#efe7d8", "#c2410c"]
  },
  {
    id: "graphite-mono",
    name: "Graphite Mono",
    line: "Neutral dark charcoal with high-contrast silver and mint",
    type: "dark",
    swatches: ["#121316", "#1d1f24", "#e4e4e7"]
  }
];
