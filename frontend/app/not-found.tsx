import Link from "next/link";
import { ArrowLeft, MagnifyingGlass } from "@/components/icons";
import { PageHero } from "@/components/PageHero";

export default function NotFound() {
  return (
    <>
      <PageHero eyebrow="404" title="Halaman Tidak Ditemukan" />
      <section className="section-padding">
        <div className="container">
          <div className="mx-auto max-w-xl text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-primary-600">
              <MagnifyingGlass size={30} weight="bold" />
            </div>
            <h2 className="mt-6 font-display text-2xl font-bold text-primary-900">
              Konten yang Anda cari tidak tersedia
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Halaman mungkin telah dipindahkan, dihapus, atau alamatnya salah. Silakan kembali ke
              halaman awal untuk melanjutkan penjelajahan.
            </p>
            <Link href="/" className="btn btn--primary mt-8">
              <ArrowLeft size={16} weight="bold" />
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}