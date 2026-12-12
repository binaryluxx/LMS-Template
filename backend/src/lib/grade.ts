export type QuestionKind = "PG" | "ESSAY";

export interface GradableQuestion {
  id: string;
  type: QuestionKind;
  score: number;
  correctOptionId: string | null;
  /** Kunci jawaban lengkap untuk soal PG multi-jawaban (multipleCorrect). */
  correctOptionIds?: string[] | null;
  multipleCorrect?: boolean;
}

export interface GradableAnswer {
  questionId: string;
  optionId: string | null;
  /** Pilihan siswa untuk soal PG multi-jawaban. */
  optionIds?: string[] | null;
  answerText: string | null;
}

export interface QuestionGrade {
  correct: boolean;
  score: number;
}

export interface GradeResult {
  pgScore: number;
  essayScore: number;
  totalScore: number;
  maxScore: number;
  hasEssay: boolean;
  perQuestion: Record<string, QuestionGrade>;
}

/**
 * Penilaian otomatis:
 * - PG single: skor penuh bila optionId == correctOptionId, 0 bila salah/kosong.
 * - PG multi (multipleCorrect): skor penuh hanya bila himpunan pilihan siswa
 *   PERSIS sama dengan himpunan kunci (all-or-nothing), 0 bila beda/kosong.
 * - ESSAY: tidak dinilai otomatis; skor 0 dan menunggu koreksi guru.
 * `perQuestion` hanya berisi soal yang ada jawabannya (PG dijawab / essay terisi).
 */
export function gradeAnswers(
  questions: GradableQuestion[],
  answers: GradableAnswer[],
): GradeResult {
  const answerByQuestion = new Map(answers.map((a) => [a.questionId, a]));
  const perQuestion: Record<string, QuestionGrade> = {};
  let pgScore = 0;
  let maxScore = 0;
  let hasEssay = false;

  for (const q of questions) {
    maxScore += q.score;
    if (q.type === "ESSAY") {
      hasEssay = true;
      const answer = answerByQuestion.get(q.id);
      if (answer && answer.answerText && answer.answerText.trim().length > 0) {
        perQuestion[q.id] = { correct: false, score: 0 };
      }
      continue;
    }

    const answer = answerByQuestion.get(q.id);
    let correct = false;
    if (q.multipleCorrect) {
      const picked = (Array.isArray(answer?.optionIds) ? [...new Set(answer.optionIds)] : []).sort();
      const keys = (Array.isArray(q.correctOptionIds) ? [...new Set(q.correctOptionIds)] : []).sort();
      correct = picked.length > 0 && picked.length === keys.length && picked.every((v, i) => v === keys[i]);
    } else {
      correct = Boolean(
        answer &&
          answer.optionId &&
          q.correctOptionId &&
          answer.optionId === q.correctOptionId,
      );
    }
    const score = correct ? q.score : 0;
    if (answer) {
      perQuestion[q.id] = { correct, score };
    }
    if (correct) {
      pgScore += q.score;
    }
  }

  const totalScore = round2(pgScore);
  return {
    pgScore: totalScore,
    essayScore: 0,
    totalScore,
    maxScore: round2(maxScore),
    hasEssay,
    perQuestion,
  };
}

/** Skor akhir setelah essay dikoreksi guru. */
export function composeFinalScore(pgScore: number, essayScore: number): number {
  return round2(pgScore + essayScore);
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
