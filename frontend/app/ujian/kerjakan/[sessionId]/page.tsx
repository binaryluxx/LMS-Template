import type { Metadata } from "next";
import { ExamInterface } from "@/components/ujian/ExamInterface";

export const metadata: Metadata = {
  title: "Kerjakan Ujian",
  robots: { index: false, follow: false },
};

export default function UjianKerjakanPage() {
  return <ExamInterface />;
}
