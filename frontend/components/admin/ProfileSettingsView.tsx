"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { CheckCircle, SpinnerGap, WarningCircle } from "@/components/icons";
import { apiFetch, ApiError } from "@/lib/admin-api";
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/lib/site-settings";

const inputCls =
  "w-full rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}

export function ProfileSettingsView() {
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch<SiteSettings>("/api/settings")
      .then((data) => {
        if (!cancelled) setForm({ ...DEFAULT_SITE_SETTINGS, ...data });
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Gagal memuat profil sekolah.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const update = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const payload = { ...form };
      delete payload.updatedAt;
      const data = await apiFetch<SiteSettings>("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setForm({ ...DEFAULT_SITE_SETTINGS, ...data });
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menyimpan profil sekolah.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-100" />
        <div className="h-64 animate-pulse rounded bg-slate-100" />
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
      <div>
        <h2 className="font-display text-lg font-bold text-primary-900">Profil Institusi</h2>
        <p className="mt-1 text-xs text-slate-500">
          Perubahan tampil di situs dalam ±30 detik. Nomor HP/WA dan media sosial boleh dikosongkan.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama Pendek">
          <input
            className={inputCls}
            value={form.schoolName}
            onChange={(e) => update("schoolName", e.target.value)}
            required
          />
        </Field>
        <Field label="Nama Tampilan (navbar/footer)">
          <input
            className={inputCls}
            value={form.shortName}
            onChange={(e) => update("shortName", e.target.value)}
            required
          />
        </Field>
        <Field label="Nama Lengkap">
          <input
            className={inputCls}
            value={form.fullName}
            onChange={(e) => update("fullName", e.target.value)}
            required
          />
        </Field>
        <Field label="Tagline">
          <input
            className={inputCls}
            value={form.tagline}
            onChange={(e) => update("tagline", e.target.value)}
          />
        </Field>
      </div>

      <Field label="Deskripsi Singkat (SEO & profil)">
        <textarea
          className={inputCls}
          rows={3}
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          required
        />
      </Field>

      <Field label="Teks Profil Institusi (pisahkan paragraf dengan baris kosong)">
        <textarea
          className={inputCls}
          rows={6}
          value={form.profileText}
          onChange={(e) => update("profileText", e.target.value)}
          required
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Alamat">
          <textarea
            className={inputCls}
            rows={2}
            value={form.address}
            onChange={(e) => update("address", e.target.value)}
            required
          />
        </Field>
        <div className="grid gap-4">
          <Field label="Email">
            <input
              type="email"
              className={inputCls}
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              required
            />
          </Field>
          <Field label="Telepon">
            <input
              className={inputCls}
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
            />
          </Field>
        </div>
      </div>

      <Field label="Jam Operasional (satu baris per baris)">
        <textarea
          className={inputCls}
          rows={3}
          value={form.officeHours}
          onChange={(e) => update("officeHours", e.target.value)}
          required
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="WhatsApp (angka)">
          <input
            className={inputCls}
            value={form.whatsapp}
            onChange={(e) => update("whatsapp", e.target.value)}
            placeholder="62812..."
          />
        </Field>
        <Field label="Instagram (URL)">
          <input
            className={inputCls}
            value={form.instagram}
            onChange={(e) => update("instagram", e.target.value)}
          />
        </Field>
        <Field label="Facebook (URL)">
          <input
            className={inputCls}
            value={form.facebook}
            onChange={(e) => update("facebook", e.target.value)}
          />
        </Field>
        <Field label="YouTube (URL)">
          <input
            className={inputCls}
            value={form.youtube}
            onChange={(e) => update("youtube", e.target.value)}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Jumlah Siswa">
          <input
            type="number"
            min={0}
            className={inputCls}
            value={form.siswa}
            onChange={(e) => update("siswa", Number(e.target.value) || 0)}
          />
        </Field>
        <Field label="Jumlah Pendidik">
          <input
            type="number"
            min={0}
            className={inputCls}
            value={form.pendidik}
            onChange={(e) => update("pendidik", Number(e.target.value) || 0)}
          />
        </Field>
        <Field label="Tahun Berdiri">
          <input
            type="number"
            min={0}
            className={inputCls}
            value={form.tahunBerdiri}
            onChange={(e) => update("tahunBerdiri", Number(e.target.value) || 0)}
          />
        </Field>
        <Field label="Jumlah Prestasi">
          <input
            type="number"
            min={0}
            className={inputCls}
            value={form.prestasi}
            onChange={(e) => update("prestasi", Number(e.target.value) || 0)}
          />
        </Field>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {saved && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>Profil institusi tersimpan. Perubahan muncul di situs dalam ±30 detik.</span>
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-900 px-6 py-3 font-display text-sm font-bold text-white transition-colors hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {saving ? (
          <>
            <SpinnerGap size={16} weight="bold" className="animate-spin" /> Menyimpan...
          </>
        ) : (
          "Simpan Profil Institusi"
        )}
      </button>
    </form>
  );
}
