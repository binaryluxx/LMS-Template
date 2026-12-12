import { describe, expect, it } from "vitest";
import {
  assignAbsenNumbers,
  sortResultRows,
  type ResultExportRow,
} from "../src/lib/results-export";

const row = (
  id: string,
  nis: string | null,
  totalScore: number,
  studentName = id,
): ResultExportRow => ({
  id,
  studentName,
  nis,
  kelas: "VII.E",
  totalScore,
  maxScore: 100,
});

const rows = [row("c", "6192", 80), row("a", "6190", 90), row("b", "6191", 80)];

describe("results-export", () => {
  it("nomor absen mengikuti NIS, bukan urutan input", () => {
    const absen = assignAbsenNumbers(rows);
    expect(absen.get("a")).toBe(1);
    expect(absen.get("b")).toBe(2);
    expect(absen.get("c")).toBe(3);
  });

  it("NIS kosong ditaruh paling akhir", () => {
    const absen = assignAbsenNumbers([row("x", null, 10), row("y", "6190", 10)]);
    expect(absen.get("y")).toBe(1);
    expect(absen.get("x")).toBe(2);
  });

  it("sortir absen, nilai tertinggi, nilai terendah, dan nama", () => {
    expect(sortResultRows(rows, "absen").map((r) => r.id)).toEqual(["a", "b", "c"]);
    expect(sortResultRows(rows, "tertinggi").map((r) => r.id)).toEqual(["a", "b", "c"]);
    expect(sortResultRows(rows, "terendah").map((r) => r.id)).toEqual(["b", "c", "a"]);
    expect(sortResultRows(rows, "nama").map((r) => r.id)).toEqual(["a", "b", "c"]);
  });

  it("nilai seri diurutkan menurut absen", () => {
    const tied = [row("z", "6200", 80), row("y", "6199", 80)];
    expect(sortResultRows(tied, "tertinggi").map((r) => r.id)).toEqual(["y", "z"]);
  });
});
