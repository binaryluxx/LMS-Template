"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarBlank,
  CheckCircle,
  Clock,
  LockKey,
  PaperPlaneTilt,
  ShieldCheck,
  SignOut,
  SpinnerGap,
  WarningCircle,
} from "@/components/icons";
import { isInsideSchool, logoutTeacher, submitAttendance } from "@/lib/absensi";
import { clearSession, getSession } from "@/lib/absensi-session";
import { kelasOptions, mapelOptions, sessionOptions, statusOptions } from "@/lib/data/teachers";
import type {
  AttendanceRecord,
  AttendanceStatus,
  GeoPoint,
  Teacher,
  TeacherScheduleEntry,
} from "@/lib/types";
import { siteConfig } from "@/lib/site";
import { BrandMark } from "@/components/BrandMark";
import { AttendanceTable } from "./AttendanceTable";
import { CameraCapture } from "./CameraCapture";
import { GeoCapture } from "./GeoCapture";
import { StatCards } from "./StatCards";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";

function sessionLabelOf(item: TeacherScheduleEntry): string {
  const range = item.startTime && item.endTime ? ` (${item.startTime} - ${item.endTime})` : "";
  if (item.jamKe != null) return `Jam Ke ${item.jamKe}${range}`;
  return `${item.mapel}${range}`;
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function LiveClock() {
  const now = useClock();
  const time = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(now);
  const date = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-[var(--shadow-sm)]">
      <Clock size={22} weight="fill" className="text-primary-600" />
      <div className="leading-tight">
        <p className="font-display text-base font-bold tabular-nums text-primary-900">{time} WIB</p>
        <p className="text-[0.68rem] font-medium text-slate-400">{date}</p>
      </div>
    </div>
  );
}

export function AttendancePortal() {
  const router = useRouter();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [checking, setChecking] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [scheduleItems, setScheduleItems] = useState<TeacherScheduleEntry[]>([]);
  const [scheduleLoaded, setScheduleLoaded] = useState(false);

  const [mapel, setMapel] = useState("");
  const [kelas, setKelas] = useState("");
  const [session, setSession] = useState("");
  const [status, setStatus] = useState<AttendanceStatus>("HADIR");
  const [materi, setMateri] = useState("");

  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [geo, setGeo] = useState<GeoPoint | null>(null);
  const [cameraResetKey, setCameraResetKey] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [lastVerified, setLastVerified] = useState<boolean | null>(null);
  const formRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handle = setTimeout(() => {
      const sessionTeacher = getSession();
      if (sessionTeacher) {
        setTeacher(sessionTeacher);
        setChecking(false);
      } else {
        router.replace("/absensi/login");
      }
    }, 0);
    return () => clearTimeout(handle);
  }, [router]);

  useEffect(() => {
    if (!teacher) return;
    let cancelled = false;
    void import("@/lib/absensi").then(({ listAttendanceToday, getMySchedule }) => {
      listAttendanceToday()
        .then((list) => {
          if (!cancelled) {
            setRecords(list);
            setLoadingList(false);
          }
        })
        .catch(() => {
          if (!cancelled) setLoadingList(false);
        });
      getMySchedule()
        .then((items) => {
          if (!cancelled) {
            setScheduleItems(items);
            setScheduleLoaded(true);
          }
        })
        .catch(() => {
          if (!cancelled) setScheduleLoaded(true);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [teacher]);

  // Pilih otomatis slot jadwal yang sedang/akan berlangsung hari ini.
  useEffect(() => {
    if (!scheduleLoaded || scheduleItems.length === 0) return;
    const dayName = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
    })
      .format(new Date())
      .toUpperCase();
    const timeNow = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .format(new Date())
      .replace(".", ":");
    const todayItems = scheduleItems.filter(
      (item) => (item.day ?? "").toUpperCase() === dayName,
    );
    const current =
      todayItems.find(
        (item) =>
          item.startTime && item.endTime && timeNow >= item.startTime && timeNow <= item.endTime,
      ) ?? todayItems.find((item) => item.startTime && timeNow < item.startTime);
    if (!current) return;
    const handle = window.setTimeout(() => {
      setMapel(current.mapel);
      setKelas(current.kelas);
      setSession(sessionLabelOf(current));
    }, 0);
    return () => window.clearTimeout(handle);
  }, [scheduleLoaded, scheduleItems]);

  const handleLogout = async () => {
    try {
      await logoutTeacher();
    } finally {
      clearSession();
      router.replace("/absensi/login");
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!teacher) return;
    setError(null);
    setSuccess(false);

    if (!photoBlob) {
      setError("Foto selfie wajib diambil dari kamera langsung.");
      return;
    }
    if (!geo) {
      setError("Lokasi GPS wajib terdeteksi. Periksa izin lokasi browser.");
      return;
    }
    if (!mapel.trim() || !kelas.trim() || !session.trim() || !materi.trim()) {
      setError("Mapel, kelas, sesi, dan materi wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const record = await submitAttendance({
        teacher,
        mapel: mapel.trim(),
        kelas: kelas.trim(),
        session,
        status,
        materi: materi.trim(),
        photoBlob,
        geo,
      });
      setRecords((prev) => [record, ...prev]);
      setSuccess(true);
      setLastVerified(record.verified);
      setMapel("");
      setKelas("");
      setSession("");
      setMateri("");
      setPhotoBlob(null);
      setGeo(null);
      setCameraResetKey((k) => k + 1);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan absensi.");
    } finally {
      setSubmitting(false);
    }
  };

  const hasSchedule = scheduleItems.length > 0;
  const uniqueValues = (values: string[]) => [...new Set(values)];
  const mapelList = hasSchedule
    ? uniqueValues(scheduleItems.map((item) => item.mapel))
    : mapelOptions;
  const kelasList = hasSchedule
    ? uniqueValues(
        scheduleItems.filter((item) => !mapel || item.mapel === mapel).map((item) => item.kelas),
      )
    : kelasOptions;
  const sessionList = hasSchedule
    ? uniqueValues(
        scheduleItems
          .filter((item) => (!mapel || item.mapel === mapel) && (!kelas || item.kelas === kelas))
          .map(sessionLabelOf),
      )
    : sessionOptions;

  const handleMapelChange = (value: string) => {
    setMapel(value);
    setKelas("");
    setSession("");
  };

  const handleKelasChange = (value: string) => {
    setKelas(value);
    setSession("");
  };

  const ready = photoBlob !== null && geo !== null && isInsideSchool(geo.lat, geo.lng);

  if (checking) {
    return (
      <section className="flex min-h-[100dvh] items-center justify-center bg-slate-100 px-4">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <SpinnerGap size={28} weight="bold" className="animate-spin text-primary-600" />
          <span className="text-sm font-medium">Memeriksa sesi...</span>
        </div>
      </section>
    );
  }

  if (!teacher) return null;

  return (
    <div className="min-h-[100dvh] bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="container flex flex-col gap-3 py-4 sm:py-5">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="flex min-w-0 items-center gap-2.5 sm:gap-3"
              aria-label="Kembali ke beranda utama"
            >
              <BrandMark className="h-10 w-10 text-xs sm:h-11 sm:w-11" />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-display text-sm font-bold text-primary-900 sm:text-[0.95rem]">
                  {siteConfig.shortName}
                </span>
                <span className="truncate text-[0.62rem] font-medium uppercase tracking-wide text-slate-400 sm:text-[0.65rem]">
                  {siteConfig.tagline}
                </span>
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPassword(true)}
                title="Ubah Password"
                aria-label="Ubah Password"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-slate-300 bg-white text-slate-600 transition-all duration-200 hover:border-primary-600 hover:text-primary-600 active:scale-[0.97] sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm sm:font-semibold"
              >
                <LockKey size={16} weight="bold" />
                <span className="hidden sm:inline">Ubah Password</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar"
                aria-label="Keluar"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-slate-300 bg-white text-slate-600 transition-all duration-200 hover:border-red-300 hover:text-red-600 active:scale-[0.97] sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm sm:font-semibold"
              >
                <SignOut size={16} weight="bold" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <LiveClock />
            <p className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500 sm:text-sm">
              <ShieldCheck size={16} weight="fill" className="shrink-0 text-leaf-600" />
              <span className="truncate">
                Masuk sebagai{" "}
                <span className="font-semibold text-primary-900">{teacher.name}</span>
              </span>
            </p>
          </div>
        </div>
      </header>

      <main className="container flex flex-col gap-5 py-6 sm:gap-6 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-primary-900 sm:text-2xl">
              Portal Absensi Guru
            </h1>
            <p className="mt-1 text-sm text-slate-500">Presensi & Jurnal Mengajar</p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 underline-offset-2 hover:underline sm:text-sm"
          >
            <ArrowLeft size={14} weight="bold" />
            Beranda Utama
          </Link>
        </div>

        <StatCards records={records} />

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] sm:gap-6">
          <section ref={formRef} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-5">
              <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-primary-900">
                <PaperPlaneTilt size={20} weight="fill" className="text-primary-600" />
                Input Presensi & Jurnal
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Foto selfie + lokasi GPS diambil langsung saat mengisi, tidak bisa dipalsukan dari galeri.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {error && (
                <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div className="flex items-start gap-2.5 rounded-lg border border-leaf-400/50 bg-leaf-400/15 px-4 py-3 text-sm text-leaf-600">
                  <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
                  <span>Absensi tersimpan. Verifikasi lokasi:{" "}
                    <span className="font-semibold">{lastVerified ? "dalam area sekolah" : "di luar area"}</span>.
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="absensi-teacher" className="text-sm font-semibold text-slate-700">
                  Nama Guru / Tenaga Pendidik
                </label>
                <select
                  id="absensi-teacher"
                  value={teacher.id}
                  disabled
                  className="cursor-not-allowed rounded-lg border-[1.5px] border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none"
                >
                  <option value={teacher.id}>{teacher.name} ({teacher.nip})</option>
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="absensi-mapel" className="text-sm font-semibold text-slate-700">
                    Mata Pelajaran <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="absensi-mapel"
                    value={mapel}
                    onChange={(e) => handleMapelChange(e.target.value)}
                    required
                    className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
                  >
                    <option value="" disabled>Pilih Mapel</option>
                    {mapelList.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="absensi-kelas" className="text-sm font-semibold text-slate-700">
                    Kelas / Ruangan <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="absensi-kelas"
                    value={kelas}
                    onChange={(e) => handleKelasChange(e.target.value)}
                    required
                    className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
                  >
                    <option value="" disabled>Pilih Kelas</option>
                    {kelasList.map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="absensi-session" className="text-sm font-semibold text-slate-700">
                    Sesi Jam Ke-
                  </label>
                  <select
                    id="absensi-session"
                    value={session}
                    onChange={(e) => setSession(e.target.value)}
                    required
                    className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
                  >
                    <option value="" disabled>Pilih Sesi</option>
                    {sessionList.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="absensi-status" className="text-sm font-semibold text-slate-700">
                    Status Kehadiran
                  </label>
                  <select
                    id="absensi-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
                    className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
                  >
                    {statusOptions.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="absensi-materi" className="text-sm font-semibold text-slate-700">
                  Ringkasan Jurnal Materi Pembelajaran <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="absensi-materi"
                  rows={3}
                  value={materi}
                  onChange={(e) => setMateri(e.target.value)}
                  placeholder="Tuliskan topik materi, capaian pembelajaran, atau catatan siswa hari ini..."
                  required
                  className="min-h-[84px] resize-y rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
                />
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  Foto Selfie (kamera langsung) <span className="text-red-500">*</span>
                </span>
                <CameraCapture onCapture={setPhotoBlob} resetKey={cameraResetKey} />
                <GeoCapture onCapture={setGeo} />
              </div>

              <div
                className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold ${
                  ready
                    ? "bg-leaf-400/15 text-leaf-600"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                <ShieldCheck size={16} weight="fill" />
                {ready
                  ? "Foto & lokasi siap diverifikasi sebagai bukti kehadiran."
                  : "Foto selfie dan lokasi di dalam area sekolah wajib diambil sebelum menyimpan."}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-lime-400 px-6 py-3 font-display text-sm font-bold text-primary-900 shadow-[0_4px_14px_rgba(230,242,82,0.3)] transition-all duration-200 hover:bg-lime-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <SpinnerGap size={18} weight="bold" className="animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <PaperPlaneTilt size={18} weight="fill" />
                    Simpan Presensi & Jurnal
                  </>
                )}
              </button>

              <p className="flex items-center gap-1.5 text-[0.68rem] text-slate-400">
                <CalendarBlank size={13} weight="fill" />
                Waktu dan lokasi dicatat pada saat penyimpanan dan diverifikasi admin.
              </p>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            {loadingList ? (
              <div className="flex flex-col gap-4">
                <div className="h-6 w-52 animate-pulse rounded bg-slate-100" />
                <div className="h-24 animate-pulse rounded bg-slate-100" />
                <div className="h-24 animate-pulse rounded bg-slate-100" />
              </div>
            ) : (
              <AttendanceTable records={records} />
            )}
          </section>
        </div>

        <p className="text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} {siteConfig.fullName}. Sistem Presensi Digital Guru.
        </p>
      </main>

      {showPassword && (
        <ChangePasswordDialog endpoint="/api/teachers/password" onClose={() => setShowPassword(false)} />
      )}
    </div>
  );
}