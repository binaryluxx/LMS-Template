"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SpinnerGap } from "@/components/icons";
import { Timer, Warning, PaperPlaneTilt, ShieldCheck, Lock, CheckCircle, Hourglass } from "@phosphor-icons/react";
import { getSessionPayload, heartbeatSession, reportViolation, saveAnswer, submitExam, UjianError } from "@/lib/ujian";
import type { ExamPayload, ExamQuestion, ExamResult } from "@/lib/types";

const MAX_VIOLATIONS = 5;
const HEARTBEAT_MS = 30_000;

type Phase = "loading" | "working" | "warning" | "submitting" | "result" | "locked";

export function ExamInterface() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;

  const [payload, setPayload] = useState<ExamPayload | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [remainingMs, setRemainingMs] = useState(0);
  const [violations, setViolations] = useState(0);
  const [violationReason, setViolationReason] = useState<"back" | "leave" | null>(null);
  const [answers, setAnswers] = useState<Record<string, { optionId?: string | null; optionIds?: string[] | null; answerText?: string | null }>>({});
  const [result, setResult] = useState<ExamResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const serverOffsetRef = useRef(0);
  const endsAtRef = useRef(0);
  const violationsRef = useRef(0);
  const lastViolationAtRef = useRef(0);
  const historyGuardRef = useRef(false);
  const submittedRef = useRef(false);
  const retryAtRef = useRef(0);
  const answersRef = useRef(answers);
  const saveTimerRef = useRef<number | null>(null);
  const answersSavedRef = useRef(new Set<string>());
  const submitInFlightRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  /* ------------------------------ Load payload ------------------------------ */

  useEffect(() => {
    let cancelled = false;
    getSessionPayload(sessionId)
      .then((p) => {
        if (cancelled) return;
        setPayload(p);
        serverOffsetRef.current = Date.parse(p.serverTime) - Date.now();
        endsAtRef.current = Date.parse(p.endsAt);
        violationsRef.current = p.violations ?? 0;
        setViolations(violationsRef.current);
        const initial: Record<string, { optionId?: string | null; optionIds?: string[] | null; answerText?: string | null }> = {};
        for (const a of p.answers) {
          initial[a.questionId] = { optionId: a.optionId, optionIds: a.optionIds ?? null, answerText: a.answerText };
          answersSavedRef.current.add(a.questionId);
        }
        setAnswers(initial);
        if (p.submitted) {
          setResult(p.result ?? null);
          setPhase("result");
        } else {
          setPhase("working");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof UjianError ? err.message : "Gagal memuat ujian.");
          setPhase("locked");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  /* ------------------------------ Forced submit ------------------------------ */

  const doSubmit = useCallback(
    async (reason: "manual" | "timeout" | "violation" | "expired") => {
      if (submittedRef.current || submitInFlightRef.current) return;
      submitInFlightRef.current = true;
      submittedRef.current = true;
      setPhase("submitting");
      try {
        const res = await submitExam(sessionId);
        setResult(res);
        setPhase("result");
      } catch (err) {
        submittedRef.current = false;
        submitInFlightRef.current = false;
        const status = err instanceof UjianError ? err.status : undefined;
        setError(err instanceof UjianError ? err.message : "Gagal mengirim jawaban.");
        if (status && status >= 400 && status < 500 && status !== 429) {
          // 4xx tak akan berubah dengan diulang; berhenti agar tidak badai request.
          setPhase("locked");
        } else {
          retryAtRef.current = Date.now() + 5000;
          setPhase("working");
        }
      }
      void reason;
    },
    [sessionId],
  );

  /* ------------------------------ Timer (server-sync) ------------------------------ */

  useEffect(() => {
    if (phase !== "working" && phase !== "warning") return;
    const tick = () => {
      const remaining = endsAtRef.current - (Date.now() + serverOffsetRef.current);
      setRemainingMs(Math.max(0, remaining));
      if (remaining <= 0 && !submittedRef.current && Date.now() >= retryAtRef.current) {
        void doSubmit("timeout");
      }
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [phase, doSubmit]);

  const mmss = useMemo(() => {
    const total = Math.floor(remainingMs / 1000);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [remainingMs]);

  /* ------------------------------ Heartbeat ------------------------------ */

  useEffect(() => {
    if (phase !== "working" && phase !== "warning") return;
    const beat = () => {
      heartbeatSession(sessionId)
        .then((res) => {
          serverOffsetRef.current = Date.parse(res.serverTime) - Date.now();
          if (res.endsAt) endsAtRef.current = Date.parse(res.endsAt);
          if (typeof res.violations === "number" && res.violations > violationsRef.current) {
            violationsRef.current = res.violations;
            setViolations(res.violations);
            if (res.locked || res.violations >= MAX_VIOLATIONS) void doSubmit("violation");
            else setPhase("warning");
          }
          if (res.locked && !submittedRef.current) void doSubmit("violation");
          else if (res.expired && !submittedRef.current) void doSubmit("expired");
        })
        .catch(() => {
          // backend tak terjangkau; timer lokal tetap berjalan
        });
    };
    beat();
    const interval = window.setInterval(beat, HEARTBEAT_MS);
    return () => window.clearInterval(interval);
  }, [phase, sessionId, doSubmit]);

  /* ------------------------------ Anti-cheat (desktop + iOS/Android) ------------------------------ */

  const reportToServer = useCallback(async () => {
    try {
      const res = await reportViolation(sessionId);
      if (res.violations > violationsRef.current) {
        violationsRef.current = res.violations;
        setViolations(res.violations);
        if (res.violations >= MAX_VIOLATIONS) void doSubmit("violation");
      }
      if (res.locked && !submittedRef.current) void doSubmit("violation");
    } catch {
      // laporan gagal (mis. offline); hitungan lokal tetap berlaku
    }
  }, [sessionId, doSubmit]);

  useEffect(() => {
    // Modal peringatan & proses submit tetap dijaga: back tidak boleh lolos.
    if (phase !== "working" && phase !== "warning" && phase !== "submitting") return;

    /* Pasang satu entri history tambahan. Tombol back mendarat di entri ini
       (URL sama), lalu kita dorong lagi + catat sebagai pelanggaran — siswa
       tidak bisa kembali ke halaman sebelum ujian sebelum menyelesaikannya. */
    if (!historyGuardRef.current) {
      const current = (window.history.state ?? {}) as Record<string, unknown>;
      window.history.pushState({ ...current, examGuard: true }, "", window.location.href);
      historyGuardRef.current = true;
    }

    const onViolation = (reason: "back" | "leave") => {
      if (submittedRef.current) return;
      const now = Date.now();
      // Satu kejadian bisa memicu visibilitychange + blur sekaligus.
      if (now - lastViolationAtRef.current < 2000) return;
      lastViolationAtRef.current = now;
      violationsRef.current += 1;
      setViolations(violationsRef.current);
      setViolationReason(reason);
      if (violationsRef.current >= MAX_VIOLATIONS) {
        // Lapor dulu agar server mencatat pelanggaran terakhir & mengunci, baru submit.
        void reportToServer().finally(() => void doSubmit("violation"));
      } else {
        setPhase("warning");
        void reportToServer();
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") onViolation("leave");
    };
    const onPopState = () => {
      // Back ditekan: tetap di halaman ujian, dan upaya keluar langsung dicatat.
      const current = (window.history.state ?? {}) as Record<string, unknown>;
      window.history.pushState({ ...current, examGuard: true }, "", window.location.href);
      onViolation("back");
    };

    /* blur & beforeunload sengaja TIDAK dihitung: keduanya sering menyala
       tanpa siswa keluar halaman (keyboard HP, pop-up browser/aplikasi lain,
       refresh saat jaringan putus). Pindah tab/aplikasi tetap tertangkap
       visibilitychange, dan jeda heartbeat di server menangkap halaman ditinggal. */
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("popstate", onPopState);
    };
  }, [phase, doSubmit, reportToServer]);

  /* ------------------------------ Wake lock (cegah layar mati dianggap curang) ------------------------------ */

  useEffect(() => {
    if (phase !== "working" && phase !== "warning") return;

    type Sentinel = { release: () => Promise<void> };
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<Sentinel> };
    };
    let sentinel: Sentinel | null = null;
    let disposed = false;

    const acquire = async () => {
      if (disposed || document.visibilityState !== "visible") return;
      try {
        sentinel = (await nav.wakeLock?.request("screen")) ?? null;
      } catch {
        // API tidak didukung / ditolak browser
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void acquire();
    };

    void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisible);
      void sentinel?.release().catch(() => {});
    };
  }, [phase]);

  /* ------------------------------ Browser restrictions ------------------------------ */

  useEffect(() => {
    if (phase !== "working") return;

    const prevent = (e: Event) => e.preventDefault();

    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onCopy = (e: ClipboardEvent) => e.preventDefault();
    const onPaste = (e: ClipboardEvent) => e.preventDefault();
    const onCut = (e: ClipboardEvent) => e.preventDefault();
    const onDragStart = (e: DragEvent) => e.preventDefault();
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const blocked =
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && ["c", "i", "j", "n", "p", "t"].includes(key)) ||
        (e.ctrlKey && e.altKey && ["n", "t", "w"].includes(key)) ||
        (e.ctrlKey && ["a", "c", "d", "f", "h", "n", "p", "s", "t", "u", "v", "w", "x"].includes(key)) ||
        (e.metaKey && ["a", "c", "p", "s", "v", "x"].includes(key)) ||
        e.altKey && key === "f4";
      if (blocked) e.preventDefault();
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const originalOpen = window.open;
    window.open = () => null;

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    document.addEventListener("cut", onCut);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    void prevent;
    return () => {
      window.open = originalOpen;
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [phase]);

  /* ------------------------------ Answer saving ------------------------------ */

  const persistAnswer = useCallback(
    (questionId: string, value: { optionId?: string | null; optionIds?: string[] | null; answerText?: string | null }) => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        void saveAnswer(sessionId, questionId, value).catch(() => {
          // jawaban disimpan lagi pada perubahan berikutnya
        });
        answersSavedRef.current.add(questionId);
      }, 400);
    },
    [sessionId],
  );

  const handleOption = (questionId: string, optionId: string) => {
    const next = { ...answersRef.current, [questionId]: { optionId } };
    setAnswers(next);
    persistAnswer(questionId, { optionId });
  };

  const handleToggleOption = (questionId: string, optionId: string) => {
    const current = answersRef.current[questionId]?.optionIds ?? [];
    const nextIds = current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId];
    const next = { ...answersRef.current, [questionId]: { optionIds: nextIds } };
    setAnswers(next);
    persistAnswer(questionId, { optionIds: nextIds });
  };

  const handleText = (questionId: string, text: string) => {
    const next = { ...answersRef.current, [questionId]: { answerText: text } };
    setAnswers(next);
    persistAnswer(questionId, { answerText: text });
  };

  const answeredCount =
    payload?.questions.filter((q) => {
      const value = answers[q.id];
      if (q.type === "PG") {
        return q.multipleCorrect ? (value?.optionIds?.length ?? 0) > 0 : Boolean(value?.optionId);
      }
      return Boolean(value?.answerText?.trim());
    }).length ?? 0;

  /* ------------------------------ Render helpers ------------------------------ */

  const renderQuestion = (q: ExamQuestion, index: number) => {
    const value = answers[q.id];
    if (q.type === "PG") {
      return (
        <div key={q.id} className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-900 font-display text-xs font-bold text-white">
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-relaxed text-slate-800">{q.text}</p>
              <p className="mt-0.5 text-xs text-slate-400">Bobot: {q.score} poin</p>
            </div>
          </div>
          {q.imageUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={q.imageUrl} alt={`Gambar soal ${index + 1}`} className="ml-10 max-h-48 max-w-[calc(100%-2.5rem)] rounded-xl border border-slate-200 object-contain" />
          )}
          <div className="ml-10 grid gap-2">
            {q.multipleCorrect && (
              <p className="text-xs font-semibold text-amber-600">Pilih semua jawaban yang benar.</p>
            )}
            {q.options.map((o, oi) => {
              const checked = q.multipleCorrect
                ? (value?.optionIds ?? []).includes(o.id)
                : value?.optionId === o.id;
              return (
                <label
                  key={o.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] px-4 py-3 text-sm transition-all duration-150 ${
                    checked
                      ? "border-primary-600 bg-primary-50 text-primary-900"
                      : "border-slate-200 bg-white text-slate-700 hover:border-primary-300"
                  }`}
                >
                  <input
                    type={q.multipleCorrect ? "checkbox" : "radio"}
                    name={q.multipleCorrect ? undefined : q.id}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-primary-900"
                    checked={checked}
                    onChange={() => (q.multipleCorrect ? handleToggleOption(q.id, o.id) : handleOption(q.id, o.id))}
                  />
                  <span className="font-semibold">{String.fromCharCode(65 + oi)}.</span>
                  <span className="flex min-w-0 flex-col gap-2">
                    {o.text && <span className="select-none">{o.text}</span>}
                    {o.imageUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={o.imageUrl}
                        alt={`Gambar opsi ${String.fromCharCode(65 + oi)}`}
                        className="max-h-32 max-w-full rounded-lg border border-slate-200 bg-white object-contain"
                      />
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      );
    }
    return (
      <div key={q.id} className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-900 font-display text-xs font-bold text-white">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-relaxed text-slate-800">{q.text}</p>
            <p className="mt-0.5 text-xs text-slate-400">Essay · Bobot: {q.score} poin</p>
          </div>
        </div>
        {q.imageUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={q.imageUrl} alt={`Gambar soal ${index + 1}`} className="ml-10 max-h-48 max-w-[calc(100%-2.5rem)] rounded-xl border border-slate-200 object-contain" />
        )}
        <textarea
          rows={4}
          value={value?.answerText ?? ""}
          onChange={(e) => handleText(q.id, e.target.value)}
          placeholder="Tulis jawaban essay Anda di sini..."
          className="ml-10 min-h-[110px] resize-y rounded-xl border-[1.5px] border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
        />
      </div>
    );
  };

  /* ------------------------------ Loading ------------------------------ */

  if (phase === "loading") {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-slate-100">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <SpinnerGap size={28} weight="bold" className="animate-spin text-primary-600" />
          <span className="text-sm font-medium">Memuat ujian...</span>
        </div>
      </div>
    );
  }

  /* ------------------------------ Locked / error ------------------------------ */

  if (phase === "locked") {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-slate-100 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-[0_24px_60px_rgba(1,51,153,0.12)]">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
            <Lock size={28} weight="fill" />
          </span>
          <h1 className="mt-4 font-display text-lg font-bold text-primary-900">Ujian Terkunci</h1>
          <p className="mt-2 text-sm text-slate-500">{error ?? "Sesi ujian tidak dapat dilanjutkan."}</p>
          <Link
            href="/ujian/mapel"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-primary-900 px-5 py-2.5 font-display text-sm font-bold text-white"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  /* ------------------------------ Result ------------------------------ */

  if (phase === "result") {
    const percent = result && result.maxScore > 0 ? Math.round((result.totalScore / result.maxScore) * 100) : 0;
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-slate-100 px-4">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-[0_24px_60px_rgba(1,51,153,0.14)]">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-leaf-400/15 text-leaf-600">
            <CheckCircle size={30} weight="fill" />
          </span>
          <h1 className="mt-4 font-display text-xl font-bold text-primary-900">Ujian Selesai</h1>
          {payload && <p className="mt-1 text-sm text-slate-500">{payload.exam.title}</p>}

          {result ? (
            <div className="mt-6 rounded-2xl bg-gradient-to-br from-primary-900 to-primary-800 p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/60">Nilai Akhir</p>
              <p className="mt-2 font-display text-4xl font-bold text-lime-400">
                {result.totalScore}
                <span className="text-lg text-white/60"> / {result.maxScore}</span>
              </p>
              <p className="mt-1 text-xs text-white/70">{percent}%</p>
              {result.status === "PENDING_ESSAY" ? (
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-200">
                  <Hourglass size={14} weight="fill" /> Essay menunggu koreksi guru
                </p>
              ) : (
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-lime-400/20 px-3 py-1 text-xs font-semibold text-lime-200">
                  <ShieldCheck size={14} weight="fill" /> Nilai otomatis terverifikasi
                </p>
              )}
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate-500">Menghitung nilai...</p>
          )}

          <Link
            href="/ujian/hasil"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-lime-400 px-6 py-3 font-display text-sm font-bold text-primary-900 transition-all duration-200 hover:bg-lime-300"
          >
            Lihat Rekapitulasi Nilai
          </Link>
        </div>
      </div>
    );
  }

  /* ------------------------------ Warning modal ------------------------------ */

  if (phase === "warning") {
    const remainingWarnings = Math.max(0, MAX_VIOLATIONS - violations);
    return (
      <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-[0_24px_60px_rgba(1,51,153,0.4)]">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-500">
            <Warning size={28} weight="fill" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-primary-900">
            Peringatan {violations} dari {MAX_VIOLATIONS}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {violationReason === "back" ? (
              <>
                Tombol <strong>kembali</strong> terdeteksi. Anda tidak dapat meninggalkan halaman ujian
                sebelum menekan <strong>Selesai &amp; Kumpulkan</strong>. Upaya ini dicatat server.
              </>
            ) : (
              <>
                Anda terdeteksi keluar dari halaman ujian (pindah tab/aplikasi, layar mati, atau membuka
                jendela lain). Aktivitas ini dicatat server, bukan hanya di perangkat ini.
              </>
            )}
          </p>
          <p className="mt-3 rounded-lg bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-700">
            Sisa peringatan: {remainingWarnings}. Pada pelanggaran ke-{MAX_VIOLATIONS}, ujian akan{" "}
            <strong>dikunci & dikirim otomatis</strong>.
          </p>
          <button
            type="button"
            onClick={() => setPhase("working")}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-900 px-6 py-3 font-display text-sm font-bold text-white transition-all duration-200 hover:bg-primary-800"
          >
            Kembali Mengerjakan Ujian
          </button>
        </div>
      </div>
    );
  }

  /* ------------------------------ Working (exam) ------------------------------ */

  const timerDanger = remainingMs < 5 * 60_000;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="container flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <h1 className="truncate font-display text-sm font-bold text-primary-900 sm:text-base">
              {payload?.exam.title}
            </h1>
            <p className="text-[0.65rem] text-slate-400">Mode Ujian Terkunci · Jangan tinggalkan halaman ini</p>
          </div>
          <div
            className={`flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2 font-display text-lg font-bold tabular-nums ${
              timerDanger
                ? "border-red-200 bg-red-50 text-red-600"
                : "border-primary-200 bg-primary-50 text-primary-900"
            }`}
          >
            <Timer size={20} weight="fill" />
            {mmss}
          </div>
        </div>
      </header>

      <main
        className="container flex-1 select-none py-6 sm:py-8"
        style={{ userSelect: "none", WebkitTouchCallout: "none" }}
      >
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <div className="mx-auto flex max-w-3xl flex-col gap-5">
          {payload?.questions.map((q, i) => renderQuestion(q, i))}
        </div>
      </main>

      <footer className="sticky bottom-0 z-40 border-t border-slate-200 bg-white">
        <div className="container flex flex-wrap items-center justify-between gap-3 py-4">
          <p className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={16} weight="fill" className="text-leaf-600" />
            Terjawab {answeredCount} dari {payload?.questions.length ?? 0} soal
          </p>
          <button
            type="button"
            onClick={() => void doSubmit("manual")}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-lime-400 px-6 py-3 font-display text-sm font-bold text-primary-900 shadow-[0_4px_14px_rgba(230,242,82,0.3)] transition-all duration-200 hover:bg-lime-300 active:scale-[0.98]"
          >
            <PaperPlaneTilt size={18} weight="fill" />
            Selesai & Kumpulkan
          </button>
        </div>
      </footer>

      {phase === "submitting" && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70">
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-white px-10 py-8 text-slate-500">
            <SpinnerGap size={30} weight="bold" className="animate-spin text-primary-600" />
            <span className="text-sm font-semibold">Mengirim jawaban & menghitung nilai...</span>
          </div>
        </div>
      )}
    </div>
  );
}
