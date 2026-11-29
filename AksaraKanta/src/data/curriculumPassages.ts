import type { CurriculumPassage, GradeLevel } from '../types';
import { getReadingPassagesByGrade, READING_PASSAGES } from './readingPassages';

export const CURRICULUM_PASSAGES: CurriculumPassage[] = READING_PASSAGES;

export function getPassagesByGrade(grade?: GradeLevel): CurriculumPassage[] {
  return getReadingPassagesByGrade(grade);
}
