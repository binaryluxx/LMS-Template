import { BookOpenText, CheckCircle, ClockAfternoon, UsersThree } from "@/components/icons";
import { teacherSeed } from "@/lib/data/teachers";
import type { AttendanceRecord } from "@/lib/types";

function StatCard({
  icon,
  tone,
  value,
  label,
}: {
  icon: React.ReactNode;
  tone: "primary" | "success" | "warning" | "info";
  value: string;
  label: string;
}) {
  const toneClass = {
    primary: "bg-primary-600/10 text-primary-700",
    success: "bg-leaf-400/30 text-leaf-600",
    warning: "bg-amber-100 text-amber-700",
    info: "bg-sky-100 text-sky-700",
  }[tone];

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-[var(--shadow-sm)]">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${toneClass}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="font-display text-lg font-bold leading-tight text-primary-900">{value}</p>
        <p className="truncate text-[0.68rem] font-medium uppercase tracking-wide text-slate-400">
          {label}
        </p>
      </div>
    </div>
  );
}

export function StatCards({ records }: { records: AttendanceRecord[] }) {
  const hadir = records.filter((r) => r.status === "HADIR" || r.status === "TERLAMBAT").length;
  const tepat = records.filter((r) => r.status === "HADIR").length;
  const tidakTepat = records.length - tepat;
  const sesiAktif = new Set(records.map((r) => r.session)).size;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard
        icon={<UsersThree size={20} weight="fill" />}
        tone="primary"
        value={`${hadir} / ${teacherSeed.length}`}
        label="Guru Hadir Hari Ini"
      />
      <StatCard
        icon={<CheckCircle size={20} weight="fill" />}
        tone="success"
        value={String(tepat)}
        label="Tepat Waktu"
      />
      <StatCard
        icon={<ClockAfternoon size={20} weight="fill" />}
        tone="warning"
        value={String(tidakTepat)}
        label="Izin / Terlambat"
      />
      <StatCard
        icon={<BookOpenText size={20} weight="fill" />}
        tone="info"
        value={`${sesiAktif} Sesi`}
        label="Jam Mengajar Aktif"
      />
    </div>
  );
}