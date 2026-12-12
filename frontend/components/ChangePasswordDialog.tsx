"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { apiBase } from "@/lib/admin-api";
import { CheckCircle, LockKey, SpinnerGap, WarningCircle, X } from "@/components/icons";

const inputCls =
  "w-full rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15";

type Props = {
  /** Endpoint password sesuai peran */
  endpoint: "/api/teachers/password" | "/api/students/password" | "/api/auth/password";
  onClose: () => void;
};

export function ChangePasswordDialog({ endpoint, onClose }: Props) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (next.length < 6) return setError("Password baru minimal 6 karakter.");
    if (next !== confirm) return setError("Konfirmasi password tidak sama.");
    if (next === current) return setError("Password baru harus berbeda dari password lama.");

    setSaving(true);
    try {
      const res = await fetch(apiBase() + endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? `Gagal mengubah password (${res.status}).`);
      setDone(true);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-10"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Ubah password"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(1,51,153,0.4)] sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-primary-900">
            <LockKey size={20} weight="fill" /> Ubah Password
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {done ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-2.5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
              <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
              <span>Password berhasil diubah. Gunakan password baru pada login berikutnya.</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-lg bg-primary-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-800"
            >
              Tutup
            </button>
          </div>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700" htmlFor="pw-current">
                Password saat ini *
              </label>
              <input
                id="pw-current"
                type="password"
                autoComplete="current-password"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
                required
                className={inputCls}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700" htmlFor="pw-new">
                Password baru *
              </label>
              <input
                id="pw-new"
                type="password"
                autoComplete="new-password"
                value={next}
                onChange={(event) => setNext(event.target.value)}
                minLength={6}
                required
                className={inputCls}
              />
              <span className="text-xs text-slate-400">Minimal 6 karakter.</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700" htmlFor="pw-confirm">
                Ulangi password baru *
              </label>
              <input
                id="pw-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                minLength={6}
                required
                className={inputCls}
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-900 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <SpinnerGap size={16} weight="bold" className="animate-spin" /> Menyimpan...
                </>
              ) : (
                "Simpan Password"
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
