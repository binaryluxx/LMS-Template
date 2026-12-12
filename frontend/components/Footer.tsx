"use client";

import Link from "next/link";
import {
  FacebookLogo,
  InstagramLogo,
  Mailbox,
  MapPin,
  Phone,
  YoutubeLogo,
  WhatsappLogo,
} from "@/components/icons";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { BrandMark } from "@/components/BrandMark";

const menuLinks = [
  { label: "Profil", href: "/#profil" },
  { label: "Program", href: "/#program" },
  { label: "Berita", href: "/berita" },
  { label: "Prestasi", href: "/prestasi" },
];

const infoLinks = [
  { label: "PPDB Online", href: "/#kontak" },
  { label: "Galeri", href: "/galeri" },
  { label: "Hubungi Kami", href: "/#kontak" },
];

export function Footer() {
  const settings = useSiteSettings();
  const socials = [
    { label: "Facebook", icon: FacebookLogo, href: settings.facebook },
    { label: "Instagram", icon: InstagramLogo, href: settings.instagram },
    { label: "YouTube", icon: YoutubeLogo, href: settings.youtube },
    { label: "WhatsApp", icon: WhatsappLogo, href: settings.whatsapp ? `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}` : "" },
  ].filter((item) => item.href.trim().length > 0);

  return (
    <footer className="bg-primary-900 pb-6 pt-12 text-white">
      <div className="container">
        <div className="grid grid-cols-1 gap-10 pb-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-4 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3">
              <BrandMark className="h-12 w-12 text-sm" />
              <span className="font-display text-base font-bold leading-snug">
                {settings.shortName}
                <br />
                {settings.tagline}
              </span>
            </div>
            <p className="max-w-[34ch] text-sm leading-relaxed text-white/55">
              {settings.description}
            </p>
            {socials.length > 0 && (
              <div className="mt-1 flex gap-3">
                {socials.map(({ label, icon: Icon, href }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white/70 transition-all duration-200 hover:-translate-y-0.5 hover:bg-lime-400 hover:text-primary-900"
                  >
                    <Icon size={18} weight="fill" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-4 font-display text-xs font-bold uppercase tracking-widest text-white/45">
              Menu
            </h3>
            <ul className="flex flex-col gap-2.5">
              {menuLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-white/70 transition-colors hover:text-lime-400">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 font-display text-xs font-bold uppercase tracking-widest text-white/45">
              Informasi
            </h3>
            <ul className="flex flex-col gap-2.5">
              {infoLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-white/70 transition-colors hover:text-lime-400">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 font-display text-xs font-bold uppercase tracking-widest text-white/45">
              Kontak
            </h3>
            <ul className="flex flex-col gap-3 text-sm text-white/70">
              <li className="flex items-start gap-2.5">
                <MapPin size={18} className="mt-0.5 shrink-0 text-lime-400" weight="fill" />
                <span>{settings.address}</span>
              </li>
              {settings.phone.trim() && (
                <li className="flex items-center gap-2.5">
                  <Phone size={18} className="shrink-0 text-lime-400" weight="fill" />
                  <span>{settings.phone}</span>
                </li>
              )}
              <li className="flex items-center gap-2.5">
                <Mailbox size={18} className="shrink-0 text-lime-400" weight="fill" />
                <a href={`mailto:${settings.email}`} className="transition-colors hover:text-lime-400">
                  {settings.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-white/40 sm:flex-row">
          <span>&copy; {new Date().getFullYear()} {settings.fullName}.</span>
          <span>Dibangun dengan LMS Template</span>
        </div>
      </div>
    </footer>
  );
}