import { describe, expect, it } from "vitest";
import { sanitizePlainText, sanitizeRichText, sanitizeToSafeText } from "../src/lib/sanitize";
import { slugify } from "../src/lib/slug";

describe("sanitize", () => {
  it("menghapus tag <script> dan isinya tidak dieksekusi", () => {
    const result = sanitizeToSafeText("Halo <script>alert('x')</script> dunia");
    expect(result).not.toContain("<script");
    expect(result).toContain("Halo");
    expect(result).toContain("dunia");
  });

  it("menghapus atribut event handler on*", () => {
    const result = sanitizeRichText('<a href="#" onclick="alert(1)">link</a>');
    expect(result).not.toContain("onclick");
    expect(result).toContain("<a");
  });

  it("menambahkan rel noopener pada tautan", () => {
    const result = sanitizeRichText('<a href="https://example.com">x</a>');
    expect(result).toContain("noopener");
  });

  it("menghapus tag berbahaya pada teks biasa", () => {
    const result = sanitizeToSafeText("<img src=x onerror=alert(1)>");
    expect(result).not.toContain("<img");
  });
});

describe("sanitizePlainText", () => {
  it("menjaga tanda & agar tetap satu karakter", () => {
    expect(sanitizePlainText("Tahfidz & Quran")).toBe("Tahfidz & Quran");
  });

  it("membuang tag tapi menjaga teks polos (anti XSS, tanpa meng-escape entitas)", () => {
    const result = sanitizePlainText("Halo <script>alert(1)</script> & dunia");
    expect(result).not.toContain("<script");
    expect(result).toContain("Halo");
    expect(result).toContain("& dunia");
  });

  it("menjaga nilai tanpa spasi berlebih di tepi", () => {
    expect(sanitizePlainText("  Matematika  ")).toBe("Matematika");
  });
});

describe("slugify", () => {
  it("membuat slug dari judul berbahasa Indonesia", () => {
    expect(slugify("Peringatan Hari Pendidikan Nasional 2026")).toBe(
      "peringatan-hari-pendidikan-nasional-2026",
    );
  });

  it("menghapus karakter non alfanumerik", () => {
    expect(slugify("Halo Dunia! (2026)")).toBe("halo-dunia-2026");
  });
});