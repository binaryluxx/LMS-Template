import { describe, expect, it } from "vitest";
import { validatePgOptions, validateQuestionContent } from "../src/lib/exam-options";

describe("validateQuestionContent", () => {
  it("menerima soal bergambar tanpa teks", () => {
    expect(validateQuestionContent("", "/uploads/a.png")).toBeNull();
  });

  it("menolak soal tanpa teks dan tanpa gambar", () => {
    expect(validateQuestionContent("  ", null)).toBe("Soal wajib memiliki teks atau gambar");
  });
});

describe("validatePgOptions", () => {
  it("menerima opsi bergambar tanpa teks", () => {
    expect(
      validatePgOptions(
        [
          { text: "", imageUrl: "/uploads/a.png", isCorrect: true },
          { text: "", imageUrl: "/uploads/b.png", isCorrect: false },
        ],
        false,
      ),
    ).toBeNull();
  });

  it("menolak opsi tanpa teks dan tanpa gambar", () => {
    expect(
      validatePgOptions(
        [
          { text: "", imageUrl: null, isCorrect: true },
          { text: "B", imageUrl: null, isCorrect: false },
        ],
        false,
      ),
    ).toBe("Setiap opsi wajib memiliki teks atau gambar");
  });

  it("tetap mewajibkan tepat satu kunci pada soal single-select", () => {
    expect(
      validatePgOptions(
        [
          { text: "A", isCorrect: true },
          { text: "B", imageUrl: "/uploads/b.png", isCorrect: true },
        ],
        false,
      ),
    ).toBe("Wajib memilih tepat 1 kunci jawaban");
  });
});
