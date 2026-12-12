"use client";

import { Clock, EnvelopeSimple, MapPin, Phone } from "@/components/icons";
import { Reveal } from "@/components/Reveal";
import { ContactForm } from "@/components/home/ContactForm";
import { useSiteSettings } from "@/components/SiteSettingsProvider";

export function Kontak() {
  const settings = useSiteSettings();
  const contactItems = [
    { icon: MapPin, title: "Alamat", detail: settings.address },
    ...(settings.phone.trim()
      ? [{ icon: Phone, title: "Telepon", detail: settings.phone }]
      : []),
    { icon: EnvelopeSimple, title: "Email", detail: settings.email, href: `mailto:${settings.email}` },
    { icon: Clock, title: "Jam Operasional", detail: settings.officeHours },
  ];
  return (
    <section id="kontak" className="section-padding">
      <div className="container">
        <Reveal>
          <div className="section-head">
            <span className="section-label">Hubungi Kami</span>
            <h2 className="section-title">Kontak &amp; Informasi</h2>
            <p className="section-subtitle">
              Ada pertanyaan? Kirim pesan melalui formulir atau gunakan kontak di samping.
            </p>
          </div>
        </Reveal>

        <div className="grid gap-12 lg:grid-cols-2">
          <Reveal>
            <div className="flex flex-col gap-6">
              {contactItems.map(({ icon: Icon, title, detail, href }) => (
                <div key={title} className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-lg text-primary-600">
                    <Icon size={22} weight="fill" />
                  </div>
                  <div>
                    <h4 className="font-display text-sm font-bold text-primary-900">{title}</h4>
                    {href ? (
                      <a
                        href={href}
                        className="text-sm leading-relaxed text-slate-600 transition-colors hover:text-primary-600"
                      >
                        {detail}
                      </a>
                    ) : (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                        {detail}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              <ContactForm />
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="flex aspect-[16/10] flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary-900 to-primary-800 p-8 text-center text-white">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-lime-400">
                <MapPin size={28} weight="fill" />
              </span>
              <h3 className="mt-5 font-display text-lg font-bold">Lokasi Institusi</h3>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/70">
                {settings.address}
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}