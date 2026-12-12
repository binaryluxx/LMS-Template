import type { Metadata } from "next";
import { AttendancePortal } from "@/components/absensi/AttendancePortal";

export const metadata: Metadata = {
  title: "Absensi Guru",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AbsensiPage() {
  return <AttendancePortal />;
}