import { describe, expect, it } from "vitest";
import { composeFinalScore, gradeAnswers, round2 } from "../src/lib/grade";

describe("gradeAnswers", () => {
  const questions = [
    { id: "q1", type: "PG" as const, score: 10, correctOptionId: "o1" },
    { id: "q2", type: "PG" as const, score: 5, correctOptionId: "o5" },
    { id: "q3", type: "ESSAY" as const, score: 20, correctOptionId: null },
  ];

  it("memberi skor penuh untuk jawaban PG benar dan 0 untuk salah", () => {
    const result = gradeAnswers(questions, [
      { questionId: "q1", optionId: "o1", answerText: null },
      { questionId: "q2", optionId: "wrong", answerText: null },
    ]);
    expect(result.pgScore).toBe(10);
    expect(result.totalScore).toBe(10);
    expect(result.maxScore).toBe(35);
    expect(result.hasEssay).toBe(true);
    expect(result.perQuestion.q1).toEqual({ correct: true, score: 10 });
    expect(result.perQuestion.q2).toEqual({ correct: false, score: 0 });
  });

  it("PG kosong (tanpa jawaban) tidak menambah skor dan tidak masuk perQuestion", () => {
    const result = gradeAnswers(questions, []);
    expect(result.pgScore).toBe(0);
    expect(result.perQuestion).toEqual({});
  });

  it("essay yang terisi ditandai menunggu koreksi (skor 0)", () => {
    const result = gradeAnswers(questions, [
      { questionId: "q1", optionId: "o1", answerText: null },
      { questionId: "q3", optionId: null, answerText: "Jawaban esai..." },
    ]);
    expect(result.hasEssay).toBe(true);
    expect(result.essayScore).toBe(0);
    expect(result.perQuestion.q3).toEqual({ correct: false, score: 0 });
  });

  it("tanpa soal essay -> status bisa GRADED langsung (hasEssay false)", () => {
    const result = gradeAnswers(
      [{ id: "q1", type: "PG", score: 10, correctOptionId: "o1" }],
      [{ questionId: "q1", optionId: "o1", answerText: null }],
    );
    expect(result.hasEssay).toBe(false);
    expect(result.pgScore).toBe(10);
  });

  it("hanya satu jawaban benar yang dihitung (bukan semua opsi)", () => {
    const result = gradeAnswers(
      [
        { id: "q1", type: "PG", score: 10, correctOptionId: "o1" },
        { id: "q2", type: "PG", score: 10, correctOptionId: "o9" },
      ],
      [
        { questionId: "q1", optionId: "o1", answerText: null },
        { questionId: "q2", optionId: "o1", answerText: null },
      ],
    );
    expect(result.pgScore).toBe(10);
  });
});

describe("gradeAnswers multi-jawaban (multipleCorrect)", () => {
  const multi = [
    {
      id: "q1",
      type: "PG" as const,
      score: 10,
      correctOptionId: null,
      correctOptionIds: ["o1", "o3", "o5"],
      multipleCorrect: true,
    },
    { id: "q2", type: "PG" as const, score: 5, correctOptionId: "o9", multipleCorrect: false },
  ];

  it("skor penuh hanya bila himpunan pilihan persis sama dengan kunci (urutan bebas)", () => {
    const result = gradeAnswers(multi, [
      { questionId: "q1", optionId: null, optionIds: ["o5", "o1", "o3"], answerText: null },
      { questionId: "q2", optionId: "o9", answerText: null },
    ]);
    expect(result.pgScore).toBe(15);
    expect(result.perQuestion.q1).toEqual({ correct: true, score: 10 });
    expect(result.perQuestion.q2).toEqual({ correct: true, score: 5 });
  });

  it("kurang satu jawaban benar -> skor 0 (all-or-nothing)", () => {
    const result = gradeAnswers(multi, [
      { questionId: "q1", optionId: null, optionIds: ["o1", "o3"], answerText: null },
    ]);
    expect(result.pgScore).toBe(0);
    expect(result.perQuestion.q1).toEqual({ correct: false, score: 0 });
  });

  it("ada pilihan yang salah -> skor 0", () => {
    const result = gradeAnswers(multi, [
      { questionId: "q1", optionId: null, optionIds: ["o1", "o3", "o5", "o2"], answerText: null },
    ]);
    expect(result.pgScore).toBe(0);
  });

  it("dikirim kosong -> skor 0, dicatat sebagai jawaban salah", () => {
    const result = gradeAnswers(multi, [
      { questionId: "q1", optionId: null, optionIds: [], answerText: null },
    ]);
    expect(result.pgScore).toBe(0);
    expect(result.perQuestion.q1).toEqual({ correct: false, score: 0 });
  });

  it("tidak ada baris jawaban -> tidak masuk perQuestion", () => {
    const result = gradeAnswers(multi, []);
    expect(result.pgScore).toBe(0);
    expect(result.perQuestion).toEqual({});
  });

  it("duplikat pilihan tidak mengubah hasil (di-dedupe)", () => {
    const result = gradeAnswers(multi, [
      { questionId: "q1", optionId: null, optionIds: ["o1", "o1", "o3", "o5", "o3"], answerText: null },
    ]);
    expect(result.pgScore).toBe(10);
  });
});

describe("composeFinalScore", () => {
  it("menjumlahkan skor PG dan essay lalu membulatkan", () => {
    expect(composeFinalScore(20, 15)).toBe(35);
    expect(composeFinalScore(7.5, 2.5)).toBe(10);
  });
});

describe("round2", () => {
  it("membulatkan ke 2 desimal", () => {
    expect(round2(10.005)).toBe(10.01);
    expect(round2(1 / 3)).toBe(0.33);
  });
});
