import type { Metadata } from "next";
import { TeacherLMS } from "@/components/ujian/TeacherLMS";

export const metadata: Metadata = {
  title: "Konsol Guru - Ujian",
  robots: { index: false, follow: false },
};

export default function UjianGuruPage() {
  return <TeacherLMS />;
}
