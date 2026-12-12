/** Soal wajib punya isi: teks atau gambar (boleh salah satu saja). */
export function validateQuestionContent(
  text: string | undefined,
  imageUrl: string | null | undefined,
): string | null {
  if (!text?.trim() && !imageUrl) return "Soal wajib memiliki teks atau gambar";
  return null;
}

export interface OptionInput {
  text?: string;
  imageUrl?: string | null;
  isCorrect?: boolean;
}

/**
 * Validasi opsi soal PG: minimal 2 opsi, setiap opsi punya teks atau gambar,
 * lalu kunci jawaban tepat 1 (single) atau minimal 1 (multi).
 */
export function validatePgOptions(
  options: OptionInput[] | undefined,
  multipleCorrect: boolean,
): string | null {
  if (!options || options.length < 2) {
    return "Soal pilihan ganda wajib memiliki minimal 2 opsi";
  }
  if (options.some((o) => !o.text?.trim() && !o.imageUrl)) {
    return "Setiap opsi wajib memiliki teks atau gambar";
  }
  const correctCount = options.filter((o) => o.isCorrect).length;
  if (multipleCorrect) {
    if (correctCount < 1) return "Wajib memilih minimal 1 kunci jawaban";
  } else if (correctCount !== 1) {
    return "Wajib memilih tepat 1 kunci jawaban";
  }
  return null;
}
