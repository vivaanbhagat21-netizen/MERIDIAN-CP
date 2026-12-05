import type { Task } from "../types";
import {
  rateAcademicDifficultyAndGrade,
  rankAndEnrichWebTasks,
  UNIVERSAL_CRAWLER_SCRIPT,
  type RankedAcademicTask,
  type AcademicTaskDraft
} from "./webCrawler";

export type RankedToddleTask = RankedAcademicTask;

export function rateToddleDifficulty(
  title: string,
  notes: string
): { difficulty: number; lengthMinutes: number } {
  const result = rateAcademicDifficultyAndGrade(title, notes);
  return {
    difficulty: result.difficulty,
    lengthMinutes: result.lengthMinutes
  };
}

export function rankAndEnrichTasks(
  rawList: Array<{
    title: string;
    subject?: string;
    due?: string | null;
    notes?: string;
    done?: boolean;
    points?: number | string;
    noDueDate?: boolean;
  }>
): RankedToddleTask[] {
  return rankAndEnrichWebTasks(rawList as AcademicTaskDraft[], "Toddle LMS");
}

export const TODDLE_CRAWLER_SCRIPT = UNIVERSAL_CRAWLER_SCRIPT;
