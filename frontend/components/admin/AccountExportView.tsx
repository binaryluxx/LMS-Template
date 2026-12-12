"use client";

import { useState } from "react";
import {
  ChalkboardTeacher,
  DownloadSimple,
  SpinnerGap,
  UsersThree,
  WarningCircle,
} from "@/components/icons";
import { downloadAccountsXlsx } from "@/lib/accounts";

type Jenis = "guru" | "siswa";

export function AccountExportView() {
  const [busy, setBusy] = useState<Jenis | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExport = async (jenis: Jenis) => {
    setBusy(jenis);
    setError(null);
    try {
      await downloadAccountsXlsx(jenis);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunduh XLSX.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-display text-lg font-bold text-primary-900">Export Akun</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Unduh daftar username &amp; password awal semua guru/siswa dalam format XLSX. Password
          yang tampil adalah password terakhir yang diset lewat panel ini.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <ExportCard
          icon={<ChalkboardTeacher size={22} weight="fill" className="text-primary-600" />}
          title="Akun Guru"
          description="Nama, NIP, username, password, mapel utama, jam terjadwal per minggu, dan wali kelas."
          busy={busy === "guru"}
          disabled={busy !== null}
          onClick={() => void handleExport("guru")}
        />
        <ExportCard
          icon={<UsersThree size={22} weight="fill" className="text-primary-600" />}
          title="Akun Siswa"
          description="Nama, NIS, NISN, kelas, username, dan password — diurutkan per kelas."
          busy={busy === "siswa"}
          disabled={busy !== null}
          onClick={() => void handleExport("siswa")}
        />
      </div>
    </div>
  );
}

function ExportCard(props: {
  icon: React.ReactNode;
  title: string;
  description: string;
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const { icon, title, description, busy, disabled, onClick } = props;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-5">
      <div className="flex items-center gap-2.5">
        {icon}
        <h3 className="font-display text-base font-bold text-primary-900">{title}</h3>
      </div>
      <p className="text-xs leading-relaxed text-slate-500">{description}</p>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="mt-auto inline-flex items-center justify-center gap-2 rounded-lg bg-primary-900 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-primary-800 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? (
          <SpinnerGap size={16} weight="bold" className="animate-spin" />
        ) : (
          <DownloadSimple size={16} weight="bold" />
        )}
        {busy ? "Menyiapkan..." : `Unduh XLSX ${title}`}
      </button>
    </div>
  );
}
