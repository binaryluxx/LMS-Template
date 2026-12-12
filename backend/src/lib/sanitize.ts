import sanitizeHtml from "sanitize-html";

/**
 * Menetralkan input yang berpotensi mengandung HTML (termasuk tag <script>
 * dan atribut event handler on*) menjadi teks aman. Default mode "escape"
 * memastikan isi tag ikut menjadi teks biasa sehingga mustahil dieksekusi
 * sebagai markup saat dirender oleh frontend.
 */
export function sanitizeToSafeText(input: string): string {
  return sanitizeHtml(input, {
    allowedTags: [],
    allowedAttributes: {},
    disallowedTagsMode: "escape",
  }).trim();
}

/**
 * Teks pendek (mapel, kelas, materi, dsb.) yang akan dirender sebagai teks
 * polos oleh frontend. Tag dibuang lalu entitas HTML yang dihasilkan
 * sanitize-html di-decode kembali, supaya "Tahfidz & Quran" tidak berubah
 * menjadi "&amp;". Aman: karena semua tag sudah dibuang, tidak ada markup
 * tersisa yang bisa dieksekusi.
 */
export function sanitizePlainText(input: string): string {
  const stripped = sanitizeHtml(input, {
    allowedTags: [],
    allowedAttributes: {},
    disallowedTagsMode: "discard",
  }).trim();
  return stripped
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'");
}

/** Variasi yang memperbolehkan tag teks aman untuk konten XSS dibersihkan. */
export function sanitizeRichText(input: string): string {
  return sanitizeHtml(input, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "ul",
      "ol",
      "li",
      "blockquote",
      "h2",
      "h3",
      "h4",
      "a",
      "img",
    ],
    allowedAttributes: {
      a: ["href", "title", "rel", "target"],
      img: ["src", "alt", "width", "height"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesAppliedToAttributes: ["href", "src"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer",
        target: "_blank",
      }),
    },
    disallowedTagsMode: "escape",
  }).trim();
}