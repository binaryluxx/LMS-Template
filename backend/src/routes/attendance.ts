import type { FastifyInstance } from "fastify";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { readFile } from "node:fs/promises";
import path from "node:path";
import ExcelJS from "exceljs";
import multipart from "@fastify/multipart";
import { attendance, teachers } from "../db/schema";
import { db, dbReady } from "../db/client";
import { requireAdmin, requireTeacher } from "../auth/guard";
import { inspectImageBuffer, saveUpload, UPLOAD_MAX_BYTES, UPLOADS_DIR } from "../lib/upload";
import { computeVerified } from "../lib/geo";
import { sanitizePlainText } from "../lib/sanitize";
import type { AttendanceRow, TeacherRow } from "../db/schema";

const attendanceStatusSchema = z.enum([
  "HADIR",
  "TERLAMBAT",
  "IZIN",
  "SAKIT",
  "TUGAS_LUAR",
]);

const writeSchema = z.object({
  mapel: z.string().trim().min(1, "Mapel wajib diisi").max(120),
  kelas: z.string().trim().min(1, "Kelas wajib diisi").max(80),
  session: z.string().trim().min(1).max(80),
  status: attendanceStatusSchema,
  materi: z.string().trim().min(1, "Materi wajib diisi").max(100_000),
  geoLat: z.coerce.number().min(-90).max(90),
  geoLng: z.coerce.number().min(-180).max(180),
  geoAccuracy: z.coerce.number().min(0).max(5000),
  geoCapturedAt: z.string(),
});

const listQuerySchema = z.object({
  status: attendanceStatusSchema.optional(),
  teacherId: z.string().uuid().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

interface RowWithTeacher extends AttendanceRow {
  teacher: TeacherRow;
}

function serializeAttendance(row: RowWithTeacher) {
  return {
    id: row.id,
    teacherId: row.teacherId,
    teacherName: row.teacher.name,
    mapel: row.mapel,
    kelas: row.kelas,
    session: row.session,
    status: row.status,
    materi: row.materi,
    photoUrl: row.photoUrl,
    geo: {
      lat: row.geoLat,
      lng: row.geoLng,
      accuracy: row.geoAccuracy,
      capturedAt: row.geoCapturedAt.toISOString(),
    },
    serverTime: row.serverTime.toISOString(),
    verified: row.verified,
  };
}

function teacherJoined() {
  return db
    .select()
    .from(attendance)
    .innerJoin(teachers, eq(attendance.teacherId, teachers.id));
}

function attendanceConditions(query: {
  status?: AttendanceRow["status"];
  teacherId?: string;
  from?: string;
  to?: string;
}) {
  const conditions = [];
  if (query.status) conditions.push(eq(attendance.status, query.status));
  if (query.teacherId) conditions.push(eq(attendance.teacherId, query.teacherId));
  if (query.from) {
    const from = new Date(query.from);
    if (!Number.isNaN(from.getTime())) conditions.push(gte(attendance.serverTime, from));
  }
  if (query.to) {
    const to = new Date(query.to);
    if (!Number.isNaN(to.getTime())) conditions.push(lte(attendance.serverTime, to));
  }
  return conditions;
}

const STATUS_LABEL: Record<string, string> = {
  HADIR: "Hadir",
  TERLAMBAT: "Terlambat",
  IZIN: "Izin Resmi",
  SAKIT: "Sakit",
  TUGAS_LUAR: "Tugas Luar",
};

const XLSX_IMAGE_EXT: Record<string, "jpeg" | "png" | "gif"> = {
  jpg: "jpeg",
  jpeg: "jpeg",
  png: "png",
  gif: "gif",
};

async function buildAttendanceWorkbook(items: RowWithTeacher[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Absensi");

  ws.columns = [
    { header: "No", key: "no", width: 6 },
    { header: "Tanggal", key: "tanggal", width: 13 },
    { header: "Waktu", key: "waktu", width: 10 },
    { header: "Guru", key: "guru", width: 30 },
    { header: "NIP", key: "nip", width: 18 },
    { header: "Mapel", key: "mapel", width: 22 },
    { header: "Kelas", key: "kelas", width: 14 },
    { header: "Sesi", key: "sesi", width: 24 },
    { header: "Status", key: "status", width: 14 },
    { header: "Materi", key: "materi", width: 42 },
    { header: "Terverifikasi", key: "ver", width: 14 },
    { header: "Latitude", key: "lat", width: 12 },
    { header: "Longitude", key: "lng", width: 12 },
    { header: "Akurasi (m)", key: "acc", width: 12 },
    { header: "Foto", key: "foto", width: 12 },
    { header: "Foto URL", key: "url", width: 46 },
  ];

  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF013399" } };
  headerRow.alignment = { vertical: "middle", horizontal: "center" };
  headerRow.height = 24;
  ws.views = [{ state: "frozen", ySplit: 1 }];

  const dateFmt = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const timeFmt = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  for (const [index, r] of items.entries()) {
    const dt = new Date(r.serverTime);
    const row = ws.addRow({
      no: index + 1,
      tanggal: dateFmt.format(dt),
      waktu: timeFmt.format(dt),
      guru: r.teacher.name,
      nip: r.teacher.nip,
      mapel: r.mapel,
      kelas: r.kelas,
      sesi: r.session,
      status: STATUS_LABEL[r.status] ?? r.status,
      materi: r.materi,
      ver: r.verified ? "Ya" : "Tidak",
      lat: Number(r.geoLat.toFixed(5)),
      lng: Number(r.geoLng.toFixed(5)),
      acc: Math.round(r.geoAccuracy),
      foto: "",
      url: r.photoUrl,
    });
    row.height = 80;

    if (r.photoUrl.startsWith("/uploads/")) {
      const name = path.basename(r.photoUrl);
      const ext = (name.split(".").pop() ?? "").toLowerCase();
      const imgExt = XLSX_IMAGE_EXT[ext];
      if (imgExt) {
        try {
          const fileBuffer = await readFile(path.join(UPLOADS_DIR, name));
          const imageId = wb.addImage({
            buffer: fileBuffer as unknown as Parameters<typeof wb.addImage>[0]["buffer"],
            extension: imgExt,
          });
          ws.addImage(imageId, {
            tl: { col: 14, row: row.number - 1 },
            ext: { width: 56, height: 72 },
          });
        } catch {
          // foto tidak tersedia di disk; kolom Foto URL tetap terisi
        }
      }
    }
  }

  return (await wb.xlsx.writeBuffer()) as unknown as Buffer;
}

export async function attendanceRoutes(app: FastifyInstance): Promise<void> {
  await app.register(multipart, {
    limits: {
      files: 1,
      fileSize: UPLOAD_MAX_BYTES,
    },
  });

  app.post(
    "/api/attendance",
    {
      preHandler: requireTeacher,
      config: { rateLimit: { max: 30, timeWindow: "15 minutes" } },
    },
    async (request, reply) => {
      await dbReady;

      let fileBuffer: Buffer | null = null;
      const fields: Record<string, string> = {};
      for await (const part of request.parts()) {
        if (part.type === "file") {
          if (fileBuffer) continue;
          try {
            fileBuffer = await part.toBuffer();
          } catch {
            return reply.code(413).send({ error: "Ukuran foto melebihi batas maksimal." });
          }
        } else {
          fields[part.fieldname] = String(part.value ?? "");
        }
      }

      if (!fileBuffer) {
        return reply.code(400).send({ error: "Field 'file' (foto selfie) wajib dikirim." });
      }

      let photoName: string;
      try {
        const { ext } = inspectImageBuffer(fileBuffer);
        photoName = await saveUpload(fileBuffer, ext);
      } catch (error) {
        const msg = error instanceof Error ? error.message : "File tidak valid.";
        return reply.code(400).send({ error: msg });
      }

      const parse = writeSchema.safeParse(fields);
      if (!parse.success) {
        return reply.code(400).send({ error: "Data absensi tidak valid", detail: parse.error.flatten() });
      }
      const body = parse.data;

      const teacherId = request.teacher?.teacherId;
      if (!teacherId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }
      const serverTime = new Date();
      const capturedAt = new Date(body.geoCapturedAt);
      const capturedAtValid = !Number.isNaN(capturedAt.getTime());

      const verified =
        capturedAtValid &&
        computeVerified({
          lat: body.geoLat,
          lng: body.geoLng,
          accuracy: body.geoAccuracy,
          capturedAt,
          serverTime,
        });

      const [row] = await db
        .insert(attendance)
        .values({
          teacherId,
          mapel: sanitizePlainText(body.mapel),
          kelas: sanitizePlainText(body.kelas),
          session: sanitizePlainText(body.session),
          status: body.status,
          materi: sanitizePlainText(body.materi),
          photoUrl: `/uploads/${photoName}`,
          geoLat: body.geoLat,
          geoLng: body.geoLng,
          geoAccuracy: body.geoAccuracy,
          geoCapturedAt: capturedAtValid ? capturedAt : serverTime,
          serverTime,
          verified,
        })
        .returning();

      const teacher = await db.query.teachers.findFirst({
        where: eq(teachers.id, teacherId),
      });

      if (!row || !teacher) {
        return reply.code(500).send({ error: "Gagal menyimpan absensi" });
      }

      return reply.code(201).send(
        serializeAttendance({ ...row, teacher }),
      );
    },
  );

  app.get(
    "/api/attendance/today",
    { preHandler: requireTeacher },
    async (_request, reply) => {
      await dbReady;
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const rows = await teacherJoined()
        .where(gte(attendance.serverTime, startOfDay))
        .orderBy(desc(attendance.serverTime), desc(attendance.id))
        .limit(100);

      return reply.send(rows.map((r) => serializeAttendance({ ...r.attendance, teacher: r.teachers })));
    },
  );

  app.get(
    "/api/attendance",
    { preHandler: requireAdmin },
    async (request, reply) => {
      await dbReady;
      const parse = listQuerySchema.safeParse(request.query);
      if (!parse.success) {
        return reply.code(400).send({ error: "Parameter tidak valid" });
      }

      const conditions = attendanceConditions(parse.data);
      const where = conditions.length ? and(...conditions) : undefined;

      const rows = await teacherJoined()
        .where(where)
        .orderBy(desc(attendance.serverTime), desc(attendance.id))
        .limit(parse.data.limit)
        .offset(parse.data.offset);

      const total = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(attendance)
        .where(where)
        .then((r) => r[0]?.count ?? 0);

      const items = rows.map((r) => serializeAttendance({ ...r.attendance, teacher: r.teachers }));
      return reply.send({ items, total });
    },
  );

  app.get(
    "/api/attendance/export",
    { preHandler: requireAdmin },
    async (request, reply) => {
      await dbReady;
      const parse = listQuerySchema.safeParse(request.query);
      if (!parse.success) {
        return reply.code(400).send({ error: "Parameter tidak valid" });
      }

      const conditions = attendanceConditions(parse.data);
      const where = conditions.length ? and(...conditions) : undefined;

      const rows = await teacherJoined()
        .where(where)
        .orderBy(desc(attendance.serverTime), desc(attendance.id))
        .limit(10_000);

      const items = rows.map((r) => ({ ...r.attendance, teacher: r.teachers }));
      const buffer = await buildAttendanceWorkbook(items);

      reply.header(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      reply.header(
        "Content-Disposition",
        `attachment; filename="absensi-${new Date().toISOString().slice(0, 10)}.xlsx"`,
      );
      return reply.send(buffer);
    },
  );

  app.get("/api/attendance/:id", { preHandler: requireAdmin }, async (request, reply) => {
    await dbReady;
    const { id } = request.params as { id: string };
    const rows = await teacherJoined().where(eq(attendance.id, id)).limit(1);
    const row = rows[0];
    if (!row) {
      return reply.code(404).send({ error: "Catatan absensi tidak ditemukan" });
    }
    return reply.send(serializeAttendance({ ...row.attendance, teacher: row.teachers }));
  });

  app.delete("/api/attendance/:id", { preHandler: requireAdmin }, async (request, reply) => {
    await dbReady;
    const { id } = request.params as { id: string };
    const existing = await db.query.attendance.findFirst({ where: eq(attendance.id, id) });
    if (!existing) {
      return reply.code(404).send({ error: "Catatan absensi tidak ditemukan" });
    }
    await db.delete(attendance).where(eq(attendance.id, id));
    return reply.send({ ok: true });
  });
}