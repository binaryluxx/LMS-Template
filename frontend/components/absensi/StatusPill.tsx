import type { AttendanceStatus } from "@/lib/types";
import {
  CalendarBlank,
  CheckCircle,
  Clock,
  FirstAid,
  SuitcaseSimple,
} from "@/components/icons";

const STATUS_META: Record<AttendanceStatus, { label: string; className: string; Icon: typeof CheckCircle }> = {
  HADIR: {
    label: "Hadir",
    className: "bg-leaf-400/30 text-leaf-600",
    Icon: CheckCircle,
  },
  TERLAMBAT: {
    label: "Terlambat",
    className: "bg-amber-100 text-amber-700",
    Icon: Clock,
  },
  IZIN: {
    label: "Izin Resmi",
    className: "bg-sky-100 text-sky-700",
    Icon: CalendarBlank,
  },
  SAKIT: {
    label: "Sakit",
    className: "bg-rose-100 text-rose-700",
    Icon: FirstAid,
  },
  TUGAS_LUAR: {
    label: "Tugas Luar",
    className: "bg-slate-200 text-slate-600",
    Icon: SuitcaseSimple,
  },
};

export function StatusPill({ status }: { status: AttendanceStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wide ${meta.className}`}
    >
      <meta.Icon size={12} weight="fill" />
      {meta.label}
    </span>
  );
}