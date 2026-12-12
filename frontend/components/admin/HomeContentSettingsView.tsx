"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { CheckCircle, Plus, SpinnerGap, Trash, WarningCircle } from "@/components/icons";
import { apiFetch, apiUploadImage, ApiError } from "@/lib/admin-api";
import {
  DEFAULT_SITE_SETTINGS,
  type ProgramItem,
  type SiteSettings,
} from "@/lib/site-settings";

const inputCls =
  "w-full rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15";

const ICON_OPTIONS = [
  { value: "book", label: "Buku / Tahfidz" },
  { value: "clock", label: "Jam / Fullday" },
  { value: "translate", label: "Bahasa" },
  { value: "flask", label: "Sains" },
  { value: "trophy", label: "Prestasi / Ekskul" },
  { value: "mosque", label: "Masjid / Islami" },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}

export function HomeContentSettingsView() {
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch<SiteSettings>("/api/settings")
      .then((data) => {
        if (!cancelled) setForm({ ...DEFAULT_SITE_SETTINGS, ...data });
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Gagal memuat konten beranda.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const update = <K extends keyof SiteSettings,>(key: K, value: SiteSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  function updateProgram<K extends keyof ProgramItem>(index: number, key: K, value: ProgramItem[K]) {
    setForm((prev) => {
      const programs = prev.programs.map((item, i) => (i === index ? { ...item, [key]: value } : item));
      return { ...prev, programs };
    });
    setSaved(false);
  }

  const addProgram = () => {
    setForm((prev) => ({
      ...prev,
      programs: [
        ...prev.programs,
        {
          title: "Program Baru",
          desc: "Deskripsi program.",
          icon: "book",
          image: "/images/placeholder.png",
          wide: false,
        },
      ],
    }));
    setSaved(false);
  };

  const removeProgram = (index: number) => {
    setForm((prev) => ({ ...prev, programs: prev.programs.filter((_, i) => i !== index) }));
    setSaved(false);
  };

  const uploadImage = async (index: number, file: File) => {
    setUploading(index);
    setError(null);
    try {
      const url = await apiUploadImage(file);
      updateProgram(index, "image", url);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(null);
    }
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
      setError(err instanceof ApiError ? err.message : "Gagal menyimpan konten beranda.");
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
        <h2 className="font-display text-lg font-bold text-primary-900">Konten Beranda</h2>
        <p className="mt-1 text-xs text-slate-500">
          Program Unggulan dan testimoni di bawah galeri. Perubahan tampil dalam ±30 detik.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Judul Bagian Program">
          <input
            className={inputCls}
            value={form.programTitle}
            onChange={(e) => update("programTitle", e.target.value)}
            required
          />
        </Field>
        <Field label="Subjudul Bagian Program">
          <input
            className={inputCls}
            value={form.programSubtitle}
            onChange={(e) => update("programSubtitle", e.target.value)}
          />
        </Field>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-sm font-bold uppercase tracking-wide text-slate-500">
            Daftar Program ({form.programs.length})
          </h3>
          <button
            type="button"
            onClick={addProgram}
            className="inline-flex items-center gap-1.5 rounded-lg bg-lime-400 px-3 py-2 text-xs font-bold text-primary-900 hover:bg-lime-300"
          >
            <Plus size={14} weight="bold" /> Tambah Program
          </button>
        </div>

        {form.programs.map((program, index) => (
          <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-400">
                Program #{index + 1}
              </span>
              <button
                type="button"
                onClick={() => removeProgram(index)}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash size={13} weight="bold" /> Hapus
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Judul">
                <input
                  className={inputCls}
                  value={program.title}
                  onChange={(e) => updateProgram(index, "title", e.target.value)}
                  required
                />
              </Field>
              <Field label="Ikon">
                <select
                  className={inputCls}
                  value={program.icon}
                  onChange={(e) => updateProgram(index, "icon", e.target.value)}
                >
                  {ICON_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Deskripsi">
                  <textarea
                    className={inputCls}
                    rows={2}
                    value={program.desc}
                    onChange={(e) => updateProgram(index, "desc", e.target.value)}
                    required
                  />
                </Field>
              </div>
              <Field label="Gambar (URL)">
                <input
                  className={inputCls}
                  value={program.image}
                  onChange={(e) => updateProgram(index, "image", e.target.value)}
                  required
                />
              </Field>
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-slate-700">Upload Gambar</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void uploadImage(index, file);
                  }}
                  className="text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-900 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
                />
                {uploading === index && (
                  <span className="text-xs text-slate-500">Mengunggah...</span>
                )}
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={program.wide}
                  onChange={(e) => updateProgram(index, "wide", e.target.checked)}
                  className="h-4 w-4"
                />
                Kartu lebar (2 kolom)
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        <h3 className="font-display text-sm font-bold uppercase tracking-wide text-slate-500">
          Testimoni (di bawah galeri)
        </h3>
        <Field label="Isi Testimoni">
          <textarea
            className={inputCls}
            rows={3}
            value={form.testimonial.quote}
            onChange={(e) => update("testimonial", { ...form.testimonial, quote: e.target.value })}
            required
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama">
            <input
              className={inputCls}
              value={form.testimonial.name}
              onChange={(e) => update("testimonial", { ...form.testimonial, name: e.target.value })}
              required
            />
          </Field>
          <Field label="Keterangan (mis. Orang Tua Siswa Kelas VIII)">
            <input
              className={inputCls}
              value={form.testimonial.role}
              onChange={(e) => update("testimonial", { ...form.testimonial, role: e.target.value })}
              required
            />
          </Field>
        </div>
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
          <span>Konten beranda tersimpan. Perubahan muncul dalam ±30 detik.</span>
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
          "Simpan Konten Beranda"
        )}
      </button>
    </form>
  );
}
