export type ResultSort = "absen" | "tertinggi" | "terendah" | "nama";

export const resultSortValues: ResultSort[] = ["absen", "tertinggi", "terendah", "nama"];

export interface ResultExportRow {
  id: string;
  studentName: string;
  nis: string | null;
  kelas: string;
  totalScore: number;
  maxScore: number;
}

/** Urutan absen di sekolah = urutan NIS. NIS kosong ditaruh paling akhir. */
function compareNis(a: ResultExportRow, b: ResultExportRow): number {
  const na = a.nis ? Number(a.nis) : NaN;
  const nb = b.nis ? Number(b.nis) : NaN;
  const aNum = Number.isFinite(na);
  const bNum = Number.isFinite(nb);
  if (aNum && bNum && na !== nb) return na - nb;
  if (aNum !== bNum) return aNum ? -1 : 1;
  return (
    (a.nis ?? "").localeCompare(b.nis ?? "", "id") ||
    a.studentName.localeCompare(b.studentName, "id")
  );
}

/** Nomor absen 1..n per kelas, dihitung dari NIS (bukan dari urutan tampil). */
export function assignAbsenNumbers(rows: ResultExportRow[]): Map<string, number> {
  const result = new Map<string, number>();
  for (const row of [...rows].sort(compareNis)) result.set(row.id, result.size + 1);
  return result;
}

/** Urutkan baris untuk tampilan dan XLSX; skor seri diurutkan menurut absen. */
export function sortResultRows(rows: ResultExportRow[], sort: ResultSort): ResultExportRow[] {
  const absen = assignAbsenNumbers(rows);
  const absenOf = (row: ResultExportRow) => absen.get(row.id) ?? Number.MAX_SAFE_INTEGER;
  return [...rows].sort((a, b) => {
    if (sort === "absen") return absenOf(a) - absenOf(b);
    if (sort === "nama") {
      return a.studentName.localeCompare(b.studentName, "id") || absenOf(a) - absenOf(b);
    }
    const diff = sort === "tertinggi" ? b.totalScore - a.totalScore : a.totalScore - b.totalScore;
    return diff || absenOf(a) - absenOf(b);
  });
}
