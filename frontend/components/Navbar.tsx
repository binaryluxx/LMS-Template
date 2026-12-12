"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, List, X } from "@/components/icons";
import { motion, useReducedMotion, useScroll, useMotionValueEvent } from "motion/react";
import { navLinks } from "@/lib/site";
import { BrandMark } from "@/components/BrandMark";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { getSession as getStudentSession } from "@/lib/ujian-session";
import { getSession as getTeacherSession } from "@/lib/absensi-session";

export function Navbar() {
  const settings = useSiteSettings();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const reduce = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    // CTA berubah jadi Profil bila sesi siswa/guru masih tersimpan.
    const handle = setTimeout(() => {
      setLoggedIn(Boolean(getStudentSession() || getTeacherSession()));
    }, 0);
    return () => clearTimeout(handle);
  }, [pathname]);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 12);
  });

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!isHome) return;
    const sections = document.querySelectorAll<HTMLElement>("section[id]");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 },
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isHome]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onPopState = () => setOpen(false);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const isActive = (href: string) => {
    if (href.startsWith("/berita")) return pathname.startsWith("/berita");
    if (href.startsWith("/prestasi")) return pathname.startsWith("/prestasi");
    if (href.startsWith("/galeri")) return pathname.startsWith("/galeri");
    if (href.startsWith("/absensi")) return pathname.startsWith("/absensi");
    if (href.startsWith("/ujian")) return pathname.startsWith("/ujian");
    if (href.includes("#")) return isHome && activeSection === href.split("#")[1];
    return pathname === href;
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-[70] h-[72px] border-b border-white/10 bg-primary-900/95 backdrop-blur-xl transition-shadow duration-300 ${
          scrolled ? "shadow-[0_8px_30px_rgba(1,51,153,0.25)]" : ""
        }`}
      >
        <div className="container flex h-full items-center justify-between gap-6">
          <Link href="/" className="flex shrink-0 items-center gap-3" onClick={() => setOpen(false)}>
            <BrandMark className="h-11 w-11 text-xs" />
            <span className="flex flex-col leading-tight text-white">
              <span className="font-display text-[0.95rem] font-bold tracking-wide">
                {settings.shortName}
              </span>
              <span className="text-[0.65rem] font-medium uppercase tracking-wide text-white/75">
                {settings.tagline}
              </span>
            </span>
          </Link>

          <button
            type="button"
            aria-label="Buka menu navigasi"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center text-white lg:hidden"
          >
            {open ? <X size={26} weight="bold" /> : <List size={26} weight="bold" />}
          </button>

          <nav className="hidden flex-1 items-center gap-9 lg:flex lg:justify-end">
            <ul className="flex items-center gap-8">
              {navLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className={`relative py-1 text-sm font-medium whitespace-nowrap transition-colors duration-200 hover:text-white ${
                      isActive(link.href) ? "text-white" : "text-white/85"
                    }`}
                  >
                    {link.label}
                    <span
                      className={`absolute -bottom-1 left-0 h-0.5 rounded-full bg-lime-400 transition-all duration-300 ${
                        isActive(link.href) ? "w-full" : "w-0"
                      }`}
                    />
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href={loggedIn ? "/akun" : "/ujian"}
              className="shrink-0 rounded-lg bg-lime-400 px-5 py-2.5 font-display text-sm font-bold text-primary-900 shadow-[0_4px_14px_rgba(230,242,82,0.25)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-lime-300 hover:shadow-[0_6px_20px_rgba(230,242,82,0.4)] active:translate-y-0 active:scale-[0.98]"
            >
              {loggedIn ? "Profil Saya" : "Login"}
            </Link>
          </nav>
        </div>
      </header>

      {open && (
        <motion.div
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/50 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <motion.div
        initial={reduce ? false : { x: "100%" }}
        animate={{ x: open ? "0%" : "100%" }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden={!open}
        className="fixed inset-y-0 right-0 z-[75] flex w-[min(340px,88vw)] flex-col gap-1 overflow-y-auto overscroll-contain bg-primary-900 p-8 pt-24 shadow-[0_24px_60px_rgba(1,51,153,0.35)] lg:hidden"
      >
        <nav aria-label="Navigasi utama">
          <ul className="flex flex-col">
            {navLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`block border-b border-white/10 py-3.5 text-base ${
                    isActive(link.href) ? "font-semibold text-white" : "text-white/85"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link
          href={loggedIn ? "/akun" : "/ujian"}
          onClick={() => setOpen(false)}
          className="mt-6 flex items-center justify-center gap-2 rounded-lg bg-lime-400 px-4 py-3 font-display text-sm font-bold text-primary-900"
        >
          {loggedIn ? "Profil Saya" : "Login"} <ArrowUpRight size={18} weight="bold" />
        </Link>
      </motion.div>
    </>
  );
}
