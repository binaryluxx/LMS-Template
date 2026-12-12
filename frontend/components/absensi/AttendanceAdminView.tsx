"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowsClockwise,
  CheckCircle,
  DownloadSimple,
  NavigationArrow,
  ShieldCheck,
  SpinnerGap,
  WarningCircle,
  X,
} from "@/components/icons";
import { downloadAttendanceXlsx, geoDistanceText, listAllAttendance } from "@/lib/absensi";
import { teacherSeed } from "@/lib/data/teachers";
import { formatDate, formatTime } from "@/lib/format";
import type { AttendanceRecord, AttendanceStatus } from "@/lib/types";
import { StatusPill } from "./StatusPill";

const STATUS_FILTERS: Array<{ value: AttendanceStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "Semua Status" },
  { value: "HADIR", label: "Hadir" },
  { value: "TERLAMBAT", label: "Terlambat" },
  { value: "IZIN", label: "Izin" },
  { value: "SAKIT", label: "Sakit" },
  { value: "TUGAS_LUAR", label: "Tugas Luar" },
];

export function AttendanceAdminView() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | "ALL">("ALL");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listAllAttendance();
      setRecords(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat rekap absensi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => void load(), 0);
    return () => clearTimeout(handle);
  }, [load]);

  const filtered = records.filter((r) => {
    if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
    if (teacherFilter && r.teacherId !== teacherFilter) return false;
    if (dateFilter && !r.serverTime.startsWith(dateFilter)) return false;
    return true;
  });

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxUrl(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxUrl]);

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    try {
      await downloadAttendanceXlsx({
        teacherId: teacherFilter || undefined,
        status: statusFilter === "ALL" ? undefined : statusFilter,
        from: dateFilter ? `${dateFilter}T00:00:00.000Z` : undefined,
        to: dateFilter ? `${dateFilter}T23:59:59.999Z` : undefined,
      });
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Gagal mengunduh XLSX.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-primary-900">Rekap Absensi Guru</h2>
          <p className="text-xs text-slate-400">
            Semua catatan kehadiran + bukti foto, lokasi, dan waktu (terverifikasi).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border-[1.5px] border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition-all hover:border-primary-400 hover:text-primary-700 active:scale-[0.97] disabled:opacity-50"
          >
            {loading ? (
              <SpinnerGap size={15} weight="bold" className="animate-spin" />
            ) : (
              <ArrowsClockwise size={15} weight="bold" />
            )}
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-900 px-4 py-2 text-sm font-semibold text-white transition-all duration-200 hover:bg-primary-800 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting ? (
              <SpinnerGap size={15} weight="bold" className="animate-spin" />
            ) : (
              <DownloadSimple size={15} weight="bold" />
            )}
            {exporting ? "Menyiapkan..." : "Unduh XLSX"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="absensi-status-filter" className="text-xs font-semibold text-slate-500">
            Status
          </label>
          <select
            id="absensi-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as AttendanceStatus | "ALL")}
            className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-all focus:border-primary-600"
          >
            {STATUS_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="absensi-teacher-filter" className="text-xs font-semibold text-slate-500">
            Guru
          </label>
          <select
            id="absensi-teacher-filter"
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-all focus:border-primary-600"
          >
            <option value="">Semua Guru</option>
            {teacherSeed.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="absensi-date-filter" className="text-xs font-semibold text-slate-500">
            Tanggal
          </label>
          <input
            id="absensi-date-filter"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-all focus:border-primary-600"
          />
        </div>
      </div>

      {exportError && (
        <div className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <WarningCircle size={18} weight="fill" className="shrink-0" />
          <span>{exportError}</span>
        </div>
      )}

      {error && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm text-red-700">
            <WarningCircle size={20} weight="fill" className="shrink-0" />
            {error}
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-lg border border-red-300 bg-white px-4 py-1.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100"
          >
            Coba lagi
          </button>
        </div>
      )}

      {loading && records.length === 0 ? (
        <div className="divide-y divide-slate-100">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-6 py-4">
              <div className="h-14 w-12 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-slate-100" />
              <div className="ml-auto h-5 w-16 animate-pulse rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <h3 className="font-display text-base font-bold text-primary-900">Belum ada rekap absensi</h3>
          <p className="mt-1 text-sm text-slate-500">
            Sesuaikan filter atau muat ulang untuk melihat catatan terbaru.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 text-[0.68rem] font-semibold uppercase tracking-wide text-slate-400">
                <th className="py-2.5 pr-4">Foto</th>
                <th className="py-2.5 pr-4">Guru</th>
                <th className="py-2.5 pr-4">Mapel / Kelas</th>
                <th className="py-2.5 pr-4">Waktu</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Lokasi</th>
                <th className="py-2.5">Verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.id} className="align-middle">
                  <td className="py-3.5 pr-4">
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(r.photoUrl)}
                      className="block overflow-hidden rounded-lg border border-slate-200 transition-transform hover:scale-105"
                      aria-label={`Perbesar foto absen ${r.teacherName}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={r.photoUrl}
                        alt={`Foto absen ${r.teacherName}`}
                        className="h-14 w-12 object-cover"
                      />
                    </button>
                  </td>
                  <td className="py-3.5 pr-4">
                    <p className="text-sm font-semibold text-slate-800">{r.teacherName}</p>
                    <p className="text-[0.68rem] text-slate-400">{r.session}</p>
                  </td>
                  <td className="py-3.5 pr-4">
                    <span className="mr-1.5 inline-block rounded bg-primary-600/10 px-2 py-0.5 text-[0.68rem] font-semibold text-primary-700">
                      {r.mapel}
                    </span>
                    <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[0.68rem] font-semibold text-slate-600">
                      {r.kelas}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-3.5 pr-4 text-xs text-slate-600">
                    <p className="font-mono">{formatTime(r.serverTime)} WIB</p>
                    <p className="text-[0.68rem] text-slate-400">{formatDate(r.serverTime)}</p>
                  </td>
                  <td className="py-3.5 pr-4">
                    <StatusPill status={r.status} />
                  </td>
                  <td className="py-3.5 pr-4">
                    <p className="font-mono text-xs text-slate-600">
                      {r.geo.lat.toFixed(5)}, {r.geo.lng.toFixed(5)}
                    </p>
                    <a
                      href={`https://www.google.com/maps?q=${r.geo.lat},${r.geo.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 underline-offset-2 hover:underline"
                    >
                      <NavigationArrow size={12} weight="bold" />
                      {geoDistanceText(r.geo)}
                    </a>
                  </td>
                  <td className="py-3.5">
                    {r.verified ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-400/30 px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide text-leaf-600">
                        <ShieldCheck size={12} weight="fill" />
                        Terverifikasi
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide text-amber-700">
                        <WarningCircle size={12} weight="fill" />
                        Perlu Ditinjau
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="flex items-center gap-1.5 text-xs text-slate-400">
        <CheckCircle size={14} weight="fill" className="text-leaf-600" />
        {filtered.length} catatan tampil dari {records.length} total. Klik foto untuk memperbesar.
      </p>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto absensi"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLightboxUrl(null);
          }}
        >
          <div className="relative max-h-[90vh] max-w-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt="Foto absensi guru"
              className="max-h-[85vh] w-auto rounded-xl border border-white/10 object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Tutup pratinjau"
              className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-lg transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <X size={16} weight="bold" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}