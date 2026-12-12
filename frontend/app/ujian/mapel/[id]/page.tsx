import type { Metadata } from "next";
import { ExamListPage } from "@/components/ujian/ExamListPage";

export const metadata: Metadata = {
  title: "Daftar Ujian",
  robots: { index: false, follow: false },
};

export default function UjianMapelDetailPage() {
  return <ExamListPage />;
}
