"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { CheckCircle, PaperPlaneTilt } from "@/components/icons";
import { siteConfig } from "@/lib/site";

type SubmitState = "idle" | "success";

export function ContactForm() {
  const [state, setState] = useState<SubmitState>("idle");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = String(data.get("subject") || "Pesan dari situs LMS");
    const body = [
      `Nama: ${data.get("name") ?? ""}`,
      `Email: ${data.get("email") ?? ""}`,
      "",
      String(data.get("message") ?? ""),
    ].join("\n");
    window.location.href = `mailto:${siteConfig.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setState("success");
    event.currentTarget.reset();
    setTimeout(() => setState("idle"), 5000);
  };

  return (
    <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-name" className="text-sm font-semibold text-slate-700">
            Nama Lengkap
          </label>
          <input
            type="text"
            id="contact-name"
            name="name"
            placeholder="Masukkan nama Anda"
            required
            className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-email" className="text-sm font-semibold text-slate-700">
            Email
          </label>
          <input
            type="email"
            id="contact-email"
            name="email"
            placeholder="contoh@email.com"
            required
            className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-subject" className="text-sm font-semibold text-slate-700">
          Subjek
        </label>
        <input
          type="text"
          id="contact-subject"
          name="subject"
          placeholder="Perihal pesan Anda"
          className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-message" className="text-sm font-semibold text-slate-700">
          Pesan
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          placeholder="Tuliskan pesan Anda di sini..."
          required
          className="min-h-[100px] resize-y rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
        />
      </div>

      <button
        type="submit"
        className={`inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-display text-sm font-bold text-white transition-all duration-200 ${
          state === "success"
            ? "bg-leaf-600"
            : "bg-primary-900 hover:-translate-y-0.5 hover:bg-primary-800 hover:shadow-[0_12px_30px_rgba(1,51,153,0.25)] active:translate-y-0 active:scale-[0.98]"
        }`}
      >
        {state === "success" ? (
          <>
            <CheckCircle size={18} weight="fill" />
            Aplikasi email dibuka
          </>
        ) : (
          <>
            <PaperPlaneTilt size={18} weight="fill" />
            Kirim Pesan
          </>
        )}
      </button>
    </form>
  );
}