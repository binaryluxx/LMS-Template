"use client";

import { useState } from "react";
import { ListChecks, MagnifyingGlass } from "@/components/icons";
import { teacherSeed } from "@/lib/data/teachers";
import { formatTime } from "@/lib/format";
import type { AttendanceRecord } from "@/lib/types";
import { StatusPill } from "./StatusPill";

function initials(name: string): string {
  const words = name.replace(/^(Ustadz|Ustadzah)\s+/i, "").split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "?";
  const last = words[1]?.[0] ?? first;
  return (first + last).toUpperCase();
}

function initialsTone(name: string): string {
  const palette = ["bg-primary-600/15 text-primary-700", "bg-leaf-400/30 text-leaf-600", "bg-sky-100 text-sky-700", "bg-amber-100 text-amber-700"];
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return palette[Math.abs(hash) % palette.length];
}

export function AttendanceTable({ records }: { records: AttendanceRecord[] }) {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = q
    ? records.filter(
        (r) =>
          r.teacherName.toLowerCase().includes(q) ||
          r.mapel.toLowerCase().includes(q) ||
          r.kelas.toLowerCase().includes(q),
      )
    : records;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-primary-900">
            <ListChecks size={20} weight="fill" className="text-primary-600" />
            Daftar Presensi Hari Ini
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Catatan waktu hadir dan jurnal pembelajaran terbaru.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <MagnifyingGlass size={16} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama guru / mapel..."
            className="w-full rounded-lg border-[1.5px] border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 text-[0.68rem] font-semibold uppercase tracking-wide text-slate-400">
              <th className="py-2.5 pr-4">Guru & NIP</th>
              <th className="py-2.5 pr-4">Mapel & Kelas</th>
              <th className="py-2.5 pr-4">Waktu</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5">Materi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-sm text-slate-400">
                  Belum ada catatan absensi.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-2.5">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${initialsTone(r.teacherName)}`}>
                        {initials(r.teacherName)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{r.teacherName}</p>
                        <p className="truncate text-[0.68rem] text-slate-400">
                          {teacherSeed.find((t) => t.id === r.teacherId)?.nip ?? ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 pr-4">
                    <span className="mr-1.5 inline-block rounded bg-primary-600/10 px-2 py-0.5 text-[0.68rem] font-semibold text-primary-700">
                      {r.mapel}
                    </span>
                    <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[0.68rem] font-semibold text-slate-600">
                      {r.kelas}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-3.5 pr-4 font-mono text-xs text-slate-600">
                    {formatTime(r.serverTime)} WIB
                  </td>
                  <td className="py-3.5 pr-4">
                    <StatusPill status={r.status} />
                  </td>
                  <td className="max-w-[220px] py-3.5 text-xs leading-relaxed text-slate-500">
                    {r.materi}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}