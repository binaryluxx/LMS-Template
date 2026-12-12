"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus, PencilSimple, Trash, SpinnerGap, UsersThree, X } from "@phosphor-icons/react";
import { WarningCircle } from "@/components/icons";
import {
  createStudent,
  deleteStudent,
  listStudents,
  updateStudent,
  UjianError,
} from "@/lib/ujian";
import type { StudentAdminItem } from "@/lib/types";
import { TeacherLMS } from "./TeacherLMS";

const inputCls =
  "rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15";

export function ExamAdminView() {
  return (
    <div className="flex flex-col gap-10">
      <section>
        <div className="mb-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-primary-900">
            <UsersThree size={20} weight="fill" className="text-primary-600" />
            Kelola Akun Siswa
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Tambah, ubah, atau hapus akun siswa yang dipakai untuk login portal ujian.
          </p>
        </div>
        <StudentManager />
      </section>

      <section>
        <div className="mb-4">
          <h2 className="font-display text-lg font-bold text-primary-900">Manajemen Mapel, Ujian & Soal</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Akses penuh seluruh mapel, ujian, soal, dan koreksi essay milik semua guru.
          </p>
        </div>
        <TeacherLMS embedded />
      </section>
    </div>
  );
}

function StudentManager() {
  const [items, setItems] = useState<StudentAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StudentAdminItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listStudents());
    } catch (err) {
      setError(err instanceof UjianError ? err.message : "Gagal memuat siswa.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => {
      void refresh();
    }, 0);
    return () => clearTimeout(handle);
  }, [refresh]);

  const handleDelete = async (item: StudentAdminItem) => {
    if (!window.confirm(`Hapus akun siswa "${item.name}"? Riwayat ujiannya ikut terhapus.`)) return;
    setBusyId(item.id);
    try {
      await deleteStudent(item.id);
      await refresh();
    } catch (err) {
      setError(err instanceof UjianError ? err.message : "Gagal menghapus siswa.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-400">{loading ? "Memuat..." : `${items.length} siswa`}</p>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-4 py-2.5 font-display text-sm font-bold text-primary-900 transition-all duration-200 hover:bg-lime-300 active:scale-[0.97]"
        >
          <Plus size={16} weight="bold" /> Tambah Siswa
        </button>
      </div>

      {loading ? (
        <div className="grid gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
          Belum ada akun siswa.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="hidden grid-cols-[1fr_1fr_1fr_auto] gap-3 border-b border-slate-100 px-4 py-2.5 text-[0.68rem] font-bold uppercase tracking-wider text-slate-400 sm:grid">
            <span>Nama</span>
            <span>Username</span>
            <span>Kelas</span>
            <span className="w-16 text-right">Aksi</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id} className="grid gap-2 px-4 py-3 text-sm sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center sm:gap-3">
                <span className="font-semibold text-slate-800">{item.name}</span>
                <span className="font-mono text-xs text-slate-500">{item.username}</span>
                <span className="text-xs text-slate-500">{item.kelas}</span>
                <span className="flex items-center gap-1.5 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(item);
                      setFormOpen(true);
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 hover:border-primary-400 hover:text-primary-700"
                  >
                    <PencilSimple size={14} weight="bold" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    disabled={busyId === item.id}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 hover:border-red-300 hover:text-red-600"
                  >
                    {busyId === item.id ? <SpinnerGap size={14} className="animate-spin" /> : <Trash size={14} weight="bold" />}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {formOpen && (
        <StudentFormModal
          editing={editing}
          onClose={() => setFormOpen(false)}
          onSaved={async () => {
            setFormOpen(false);
            await refresh();
          }}
          onError={setError}
        />
      )}
    </div>
  );
}

function StudentFormModal(props: {
  editing: StudentAdminItem | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  onError: (msg: string) => void;
}) {
  const { editing, onClose, onSaved, onError } = props;
  const [name, setName] = useState(editing?.name ?? "");
  const [username, setUsername] = useState(editing?.username ?? "");
  const [kelas, setKelas] = useState(editing?.kelas ?? "");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim() || !kelas.trim()) return onError("Nama, username, dan kelas wajib diisi.");
    if (!editing && password.length < 6) return onError("Password minimal 6 karakter.");
    setSaving(true);
    try {
      if (editing) {
        await updateStudent(editing.id, {
          name,
          username,
          kelas,
          ...(password ? { password } : {}),
        });
      } else {
        await createStudent({ name, username, password, kelas });
      }
      await onSaved();
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal menyimpan siswa.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-10" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(1,51,153,0.4)] sm:p-8" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-primary-900">{editing ? "Edit Siswa" : "Tambah Siswa"}</h3>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X size={18} weight="bold" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">Nama Lengkap *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className={inputCls} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">Username *</label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required className={inputCls} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">Kelas *</label>
            <input type="text" value={kelas} onChange={(e) => setKelas(e.target.value)} required placeholder="mis. Kelas VII-A" className={inputCls} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">{editing ? "Password Baru (opsional)" : "Password *"}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={editing ? "Kosongkan bila tidak diubah" : "minimal 6 karakter"}
              required={!editing}
              className={inputCls}
            />
          </div>
          <div className="mt-1 flex items-center justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border-[1.5px] border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-slate-400">
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-primary-900 px-5 py-2.5 font-display text-sm font-bold text-white hover:bg-primary-800 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <SpinnerGap size={16} weight="bold" className="animate-spin" /> Menyimpan...
                </>
              ) : (
                "Simpan"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
