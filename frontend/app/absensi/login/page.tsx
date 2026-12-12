import type { Metadata } from "next";
import { TeacherLogin } from "@/components/absensi/TeacherLogin";

export const metadata: Metadata = {
  title: "Login Absensi Guru",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AbsensiLoginPage() {
  return <TeacherLogin />;
}