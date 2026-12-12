"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CaretLeft,
  CaretRight,
  CloudArrowUp,
  LockKey,
  PencilSimple,
  Plus,
  SignOut,
  SpinnerGap,
  Trash,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { apiFetch, apiLogout, apiMe, apiUploadImage, ApiError, type AdminMe } from "@/lib/admin-api";
import { formatDate } from "@/lib/format";
import type { CursorPage } from "@/lib/types";
import { BrandMark } from "@/components/BrandMark";
import { AttendanceAdminView } from "@/components/absensi/AttendanceAdminView";
import { ExamAdminView } from "@/components/ujian/ExamAdminView";
import { AccountExportView } from "./AccountExportView";
import { ProfileSettingsView } from "./ProfileSettingsView";
import { HomeContentSettingsView } from "./HomeContentSettingsView";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";

type ModuleKey = "profile" | "home" | "news" | "achievements" | "galleries" | "absensi" | "ujian" | "akun";

interface FieldDef {
  key: string;
  label: string;
  type: "text" | "url" | "date" | "textarea" | "select";
  required?: boolean;
  options?: string[];
}

interface ModuleConfig {
  label: string;
  plural: string;
  adminPath: string;
  fields: FieldDef[];
}

const MODULE_CONFIG: Record<Exclude<ModuleKey, "profile" | "home" | "absensi" | "ujian" | "akun">, ModuleConfig> = {
  news: {
    label: "Berita",
    plural: "berita",
    adminPath: "/api/admin/news",
    fields: [
      { key: "title", label: "Judul", type: "text", required: true },
      { key: "category", label: "Kategori", type: "text", required: true },
      { key: "imageUrl", label: "URL Gambar", type: "url", required: true },
      { key: "excerpt", label: "Ringkasan (opsional)", type: "textarea" },
      { key: "content", label: "Konten", type: "textarea", required: true },
      { key: "status", label: "Status", type: "select", options: ["DRAFT", "PUBLISHED"] },
    ],
  },
  achievements: {
    label: "Prestasi",
    plural: "prestasi",
    adminPath: "/api/admin/achievements",
    fields: [
      { key: "title", label: "Judul", type: "text", required: true },
      { key: "studentName", label: "Nama Siswa", type: "text", required: true },
      {
        key: "level",
        label: "Level",
        type: "select",
        options: ["KABUPATEN", "PROVINSI", "NASIONAL", "INTERNASIONAL"],
        required: true,
      },
      { key: "date", label: "Tanggal", type: "date", required: true },
      { key: "imageUrl", label: "URL Gambar", type: "url", required: true },
      { key: "description", label: "Deskripsi", type: "textarea", required: true },
      { key: "status", label: "Status", type: "select", options: ["DRAFT", "PUBLISHED"] },
    ],
  },
  galleries: {
    label: "Galeri",
    plural: "galeri",
    adminPath: "/api/admin/galleries",
    fields: [
      { key: "title", label: "Judul", type: "text", required: true },
      { key: "eventDate", label: "Tanggal Kegiatan", type: "date", required: true },
      { key: "imageUrl", label: "URL Gambar", type: "url", required: true },
      { key: "albumUrl", label: "URL Album (opsional)", type: "url" },
      { key: "description", label: "Deskripsi", type: "textarea", required: true },
      { key: "status", label: "Status", type: "select", options: ["DRAFT", "PUBLISHED"] },
    ],
  },
};

const MODULES: Array<{ key: ModuleKey; label: string }> = [
  { key: "profile", label: "Profil Institusi" },
  { key: "home", label: "Konten Beranda" },
  ...(Object.keys(MODULE_CONFIG) as Array<keyof typeof MODULE_CONFIG>).map((key) => ({
    key,
    label: MODULE_CONFIG[key].label,
  })),
  { key: "absensi", label: "Absensi" },
  { key: "ujian", label: "Ujian" },
  { key: "akun", label: "Akun" },
];

function isSpecialModule(
  module: ModuleKey,
): module is "profile" | "home" | "absensi" | "ujian" | "akun" {
  return (
    module === "profile" || module === "home" || module === "absensi" || module === "ujian" || module === "akun"
  );
}

interface AdminItem {
  id: string;
  title: string;
  status: string;
  imageUrl?: string;
  images?: string[];
  [key: string]: unknown;
}

function subtitleOf(module: ModuleKey, item: AdminItem): string {
  if (module === "news") return String(item.category ?? "");
  if (module === "achievements") return String(item.studentName ?? "");
  return formatDate(String(item.eventDate ?? ""));
}

function dateLabel(module: ModuleKey, item: AdminItem): string {
  if (module === "news") return formatDate(String(item.createdAt ?? ""));
  if (module === "achievements") return formatDate(String(item.date ?? ""));
  return formatDate(String(item.eventDate ?? ""));
}

export function AdminPanel() {
  const router = useRouter();
  const [me, setMe] = useState<AdminMe | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [module, setModule] = useState<ModuleKey>("news");
  const [items, setItems] = useState<AdminItem[]>([]);
  const [total, setTotal] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [prevCursor, setPrevCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<AdminItem | null>(null);
  const cursorRef = useRef<string | undefined>(undefined);

  const cfg = isSpecialModule(module) ? null : MODULE_CONFIG[module];

  useEffect(() => {
    let cancelled = false;
    apiMe()
      .then((data) => {
        if (!cancelled) setMe(data);
      })
      .catch(() => {
        if (!cancelled) router.replace("/admin");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const loadPage = useCallback(
    async (cursor?: string) => {
      if (isSpecialModule(module)) return;
      setLoading(true);
      setListError(null);
      try {
        const query = `limit=10${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
        const res = await apiFetch<CursorPage<AdminItem>>(
          `${MODULE_CONFIG[module].adminPath}?${query}`,
        );
        setItems(res.items);
        setTotal(res.total);
        setNextCursor(res.nextCursor);
        setPrevCursor(res.prevCursor);
        cursorRef.current = cursor;
      } catch (err) {
        setListError(
          err instanceof ApiError ? err.message : "Backend tidak dapat dihubungi.",
        );
      } finally {
        setLoading(false);
      }
    },
    [module],
  );

  useEffect(() => {
    if (!me) return;
    const handle = setTimeout(() => void loadPage(), 0);
    return () => clearTimeout(handle);
  }, [me, loadPage]);

  const switchModule = (next: ModuleKey) => {
    setModule(next);
    setFormOpen(false);
    setEditing(null);
    setListError(null);
  };

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: AdminItem) => {
    setEditing(item);
    setFormError(null);
    setFormOpen(true);
  };

  const toggleStatus = async (item: AdminItem) => {
    setBusyId(item.id);
    try {
      const nextStatus = item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
      await apiFetch(`${cfg!.adminPath}/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadPage(cursorRef.current);
    } catch (err) {
      setListError(err instanceof ApiError ? err.message : "Gagal mengubah status.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = (item: AdminItem) => {
    setConfirmTarget(item);
  };

  const cancelDelete = () => {
    setConfirmTarget(null);
  };

  const executeDelete = async () => {
    const item = confirmTarget;
    if (!item) return;
    setConfirmTarget(null);
    setBusyId(item.id);
    setListError(null);
    try {
      await apiFetch(`${cfg!.adminPath}/${item.id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setTotal((prev) => Math.max(0, prev - 1));
      await loadPage(cursorRef.current);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setItems((prev) => prev.filter((x) => x.id !== item.id));
        setTotal((prev) => Math.max(0, prev - 1));
      } else {
        setListError(err instanceof ApiError ? err.message : "Gagal menghapus.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = async () => {
    try {
      await apiLogout();
    } catch {
      // tetap keluar dari panel
    }
    router.replace("/admin");
    router.refresh();
  };

  const handleSave = async (payload: Record<string, unknown>) => {
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await apiFetch(`${cfg!.adminPath}/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(cfg!.adminPath, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setFormOpen(false);
      setEditing(null);
      await loadPage(cursorRef.current);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Gagal menyimpan data.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="min-h-[100dvh] bg-slate-100 px-4 py-24 md:py-28">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <BrandMark className="h-11 w-11 text-xs shadow-sm" />
            <div>
              <h1 className="font-display text-xl font-bold text-primary-900">
                Dashboard Admin
              </h1>
              <p className="text-xs text-slate-500">
                {me ? `Masuk sebagai ${me.username} (${me.role})` : "Memeriksa sesi..."}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPassword(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border-[1.5px] border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all duration-200 hover:border-primary-600 hover:text-primary-600 active:scale-[0.97]"
            >
              <LockKey size={16} weight="bold" />
              Ubah Password
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded-lg border-[1.5px] border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all duration-200 hover:border-red-300 hover:text-red-600 active:scale-[0.97]"
            >
              <SignOut size={16} weight="bold" />
              Keluar
            </button>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-2">
          {MODULES.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => switchModule(key)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.97] ${
                module === key
                  ? "bg-primary-900 text-white shadow-md"
                  : "border-[1.5px] border-slate-300 bg-white text-slate-600 hover:border-primary-400 hover:text-primary-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {!formOpen && !isSpecialModule(module) && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-400">
              {loading ? "Memuat..." : `${total} ${cfg?.plural}`}
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-4 py-2.5 font-display text-sm font-bold text-primary-900 shadow-[0_4px_14px_rgba(230,242,82,0.3)] transition-all duration-200 hover:bg-lime-300 active:scale-[0.97]"
            >
              <Plus size={16} weight="bold" />
              Tambah {cfg?.label}
            </button>
          </div>
        )}

        {listError && !formOpen && !isSpecialModule(module) && (
          <div className="mb-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-sm text-red-700">
              <WarningCircle size={20} weight="fill" className="shrink-0" />
              {listError}
            </div>
            <button
              type="button"
              onClick={() => void loadPage(cursorRef.current)}
              className="rounded-lg border border-red-300 bg-white px-4 py-1.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100"
            >
              Coba lagi
            </button>
          </div>
        )}

        {formOpen ? (
          <ItemForm
            config={cfg!}
            item={editing}
            saving={saving}
            error={formError}
            onCancel={() => {
              setFormOpen(false);
              setEditing(null);
            }}
            onSave={handleSave}
          />
        ) : module === "profile" ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6">
            <ProfileSettingsView />
          </div>
        ) : module === "home" ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6">
            <HomeContentSettingsView />
          </div>
        ) : module === "absensi" ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6">
            <AttendanceAdminView />
          </div>
        ) : module === "ujian" ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6">
            <ExamAdminView />
          </div>
        ) : module === "akun" ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6">
            <AccountExportView />
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {loading && items.length === 0 ? (
              <div className="divide-y divide-slate-100">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 px-6 py-4">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                    <div className="ml-auto h-4 w-16 animate-pulse rounded-full bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <h3 className="font-display text-base font-bold text-primary-900">
                  Belum ada {cfg!.plural}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Klik &quot;Tambah {cfg!.label}&quot; untuk membuat data pertama.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((item) => (
                  <li key={item.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-slate-800">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {subtitleOf(module, item)} · {dateLabel(module, item)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wide ${
                          item.status === "PUBLISHED"
                            ? "bg-leaf-400/30 text-leaf-600"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {item.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => void toggleStatus(item)}
                        disabled={busyId === item.id}
                        title={item.status === "PUBLISHED" ? "Arsipkan (DRAFT)" : "Publikasikan"}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-primary-400 hover:text-primary-700 disabled:opacity-40"
                      >
                        {item.status === "PUBLISHED" ? <X size={14} weight="bold" /> : <Plus size={14} weight="bold" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-primary-400 hover:text-primary-700"
                      >
                        <PencilSimple size={14} weight="bold" />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(item)}
                        disabled={busyId === item.id}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-red-300 hover:text-red-600 disabled:opacity-40"
                      >
                        <Trash size={14} weight="bold" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {(prevCursor || nextCursor) && (
              <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3">
                <button
                  type="button"
                  disabled={!prevCursor || loading}
                  onClick={() => void loadPage(prevCursor ?? undefined)}
                  className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-primary-900 transition-all hover:border-primary-400 disabled:opacity-40"
                >
                  <CaretLeft size={15} weight="bold" />
                  Sebelumnya
                </button>
                <span className="text-xs text-slate-400">
                  Total {total} {cfg!.plural}
                </span>
                <button
                  type="button"
                  disabled={!nextCursor || loading}
                  onClick={() => void loadPage(nextCursor ?? undefined)}
                  className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-primary-900 transition-all hover:border-primary-400 disabled:opacity-40"
                >
                  Selanjutnya
                  <CaretRight size={15} weight="bold" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {confirmTarget && (
        <ConfirmDialog
          title={confirmTarget.title}
          busy={busyId === confirmTarget.id}
          onCancel={cancelDelete}
          onConfirm={() => void executeDelete()}
        />
      )}

      {showPassword && (
        <ChangePasswordDialog endpoint="/api/auth/password" onClose={() => setShowPassword(false)} />
      )}
    </section>
  );
}

function ConfirmDialog({
  title,
  busy,
  onCancel,
  onConfirm,
}: {
  title: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start gap-4 p-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Trash size={22} weight="fill" />
          </span>
          <div className="min-w-0">
            <h2 id="confirm-dialog-title" className="font-display text-lg font-bold text-primary-900">
              Hapus data ini?
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              <span className="font-semibold text-slate-800">{title}</span> akan dihapus permanen dan tidak dapat
              dikembalikan.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border-[1.5px] border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:border-slate-400 active:scale-[0.97] disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-red-700 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy && <SpinnerGap size={15} weight="bold" className="animate-spin" />}
            {busy ? "Menghapus..." : "Hapus"}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ItemFormProps {
  config: ModuleConfig;
  item: AdminItem | null;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: (payload: Record<string, unknown>) => void;
}

function ItemForm({ config, item, saving, error, onCancel, onSave }: ItemFormProps) {
  const initial: Record<string, string> = {};
  for (const field of config.fields) {
    if (field.key === "imageUrl") continue;
    const value = item ? (String(item[field.key] ?? "") as string) : field.key === "status" ? "DRAFT" : "";
    initial[field.key] = value;
  }

  const [values, setValues] = useState<Record<string, string>>(initial);

  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [linkInput, setLinkInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [images, setImages] = useState<string[]>(() => {
    const existing = item?.images;
    if (existing && existing.length > 0) return existing;
    return item?.imageUrl ? [item.imageUrl] : [];
  });

  const setValue = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const appendImages = (urls: string[]) => {
    setImages((prev) => [...prev, ...urls.filter((url) => !prev.includes(url))]);
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);
    const accepted = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
    for (const file of Array.from(files)) {
      if (file.type && !accepted.has(file.type)) {
        setUploadError("Salah satu file bukan JPG, PNG, WEBP, GIF, atau AVIF. File itu dilewati.");
        continue;
      }
      if (file.size > 2 * 1024 * 1024) {
        setUploadError("Salah satu file melebihi 2 MB. File itu dilewati.");
        continue;
      }
      try {
        const url = await apiUploadImage(file);
        appendImages([url]);
      } catch (err) {
        setUploadError(err instanceof ApiError ? err.message : "Upload gambar gagal.");
        break;
      }
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const addFromLink = () => {
    const value = linkInput.trim();
    if (!value) {
      setUploadError("Tulis atau tempel link gambar terlebih dahulu.");
      return;
    }
    if (!(value.startsWith("/uploads/") || value.startsWith("/images/") || value.startsWith("https://"))) {
      setUploadError("Link harus https://, /uploads/, atau /images/.");
      return;
    }
    appendImages([value]);
    setLinkInput("");
    setUploadError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const payload: Record<string, unknown> = {};
    for (const field of config.fields) {
      if (field.key === "imageUrl") {
        payload.imageUrl = images[0] ?? "";
        payload.images = images;
        continue;
      }
      const value = values[field.key]?.trim() ?? "";
      if (field.required && !value) {
        setFormError(`Kolom "${field.label}" wajib diisi.`);
        return;
      }
      if (value) payload[field.key] = value;
    }
    onSave(payload);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6"
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-primary-900">
          {item ? `Edit ${config.label}` : `Tambah ${config.label}`}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-red-300 hover:text-red-600"
        >
          <X size={16} weight="bold" />
        </button>
      </div>

      {(error || formError) && (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>{error ?? formError}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {config.fields.map((field) => (
          <div
            key={field.key}
            className={`flex flex-col gap-1.5 ${field.type === "textarea" || field.key === "imageUrl" ? "sm:col-span-2" : ""}`}
          >
            <label
              htmlFor={field.key === "imageUrl" ? "image-manager" : `field-${field.key}`}
              className="text-sm font-semibold text-slate-700"
            >
              {field.key === "imageUrl" ? "Gambar (opsional, bisa banyak)" : field.label}
              {field.required && field.key !== "imageUrl" && <span className="text-red-500"> *</span>}
            </label>
            {field.type === "textarea" ? (
              <textarea
                id={`field-${field.key}`}
                rows={4}
                value={values[field.key] ?? ""}
                onChange={(e) => setValue(field.key, e.target.value)}
                className="min-h-[90px] resize-y rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
              />
            ) : field.type === "select" ? (
              <select
                id={`field-${field.key}`}
                value={values[field.key] ?? ""}
                onChange={(e) => setValue(field.key, e.target.value)}
                className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
              >
                {field.options?.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`field-${field.key}`}
                type={field.type}
                value={values[field.key] ?? ""}
                onChange={(e) => setValue(field.key, e.target.value)}
                className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
              />
            )}
            {field.key === "imageUrl" && (
              <div id="image-manager" className="flex flex-col gap-3">
                {images.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {images.map((src, i) => (
                      <div key={src + i} className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`Gambar ${i + 1}`}
                          className="h-24 w-36 rounded-lg border border-slate-200 bg-slate-100 object-cover"
                        />
                        {i === 0 && (
                          <span className="absolute left-1.5 top-1.5 rounded bg-primary-900/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                            Sampul
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(i)}
                          aria-label={`Hapus gambar ${i + 1}`}
                          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600/90 text-white shadow transition-colors hover:bg-red-700"
                        >
                          <X size={12} weight="bold" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="inline-flex items-center gap-2 rounded-lg border-[1.5px] border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-all hover:border-primary-400 hover:text-primary-700 active:scale-[0.97] disabled:opacity-60"
                  >
                    {uploading ? (
                      <SpinnerGap size={14} weight="bold" className="animate-spin" />
                    ) : (
                      <CloudArrowUp size={14} weight="bold" />
                    )}
                    {uploading ? "Mengunggah..." : "Upload dari laptop (bisa banyak)"}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    className="hidden"
                    onChange={(e) => void handleUploadFiles(e.target.files)}
                  />
                  <span className="text-xs text-slate-400">maks 2 MB per file</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={linkInput}
                    onChange={(e) => setLinkInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addFromLink();
                      }
                    }}
                    placeholder="Atau tempel link gambar (https://..., /uploads/..., /images/...)"
                    className="min-w-0 flex-1 rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
                  />
                  <button
                    type="button"
                    onClick={addFromLink}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary-900 px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-primary-800 active:scale-[0.97]"
                  >
                    <Plus size={14} weight="bold" />
                    Tambah dari link
                  </button>
                </div>

                {uploadError && <span className="text-xs font-medium text-red-600">{uploadError}</span>}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border-[1.5px] border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:border-slate-400 active:scale-[0.97]"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-primary-900 px-6 py-2.5 font-display text-sm font-bold text-white transition-all duration-200 hover:bg-primary-800 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Simpan"}
        </button>
      </div>
    </form>
  );
}