import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import ExcelJS from "exceljs";
import { z } from "zod";
import {
  assignAbsenNumbers,
  sortResultRows,
  type ResultExportRow,
  type ResultSort,
} from "../lib/results-export";
import {
  courses,
  examSessions,
  exams,
  options,
  questions,
  results,
  studentAnswers,
  teachers,
  users,
} from "../db/schema";
import { db, dbReady } from "../db/client";
import {
  requireActor,
  requireStudent,
  requireTeacherOrAdmin,
  resolveActor,
  type Actor,
} from "../auth/guard";
import { composeFinalScore, gradeAnswers } from "../lib/grade";
import { validatePgOptions, validateQuestionContent } from "../lib/exam-options";
import { sanitizePlainText } from "../lib/sanitize";
import { imageUrlSchema } from "../lib/upload";
import type {
  CourseRow,
  ExamRow,
  ExamSessionRow,
  OptionRow,
  QuestionRow,
  ResultRow,
} from "../db/schema";

const statusSchema = z.enum(["DRAFT", "PUBLISHED"]);
const questionTypeSchema = z.enum(["PG", "ESSAY"]);

/* Anti-cheat: hitungan pelanggaran disimpan di server (refresh/clear storage
   tidak mereset), dan jeda heartbeat > 3 menit dianggap keluar halaman —
   berlaku juga saat browser mobile membekukan tab di latar belakang.
   Ambang 5 (bukan 3) & jeda 3 menit: sinyal ganda/putus Wi-Fi sering
   menghasilkan 3 pelanggaran dalam hitungan detik tanpa siswa benar-benar
   keluar (terbukti 2026-12-07: sesi terkunci 5-17 dtk setelah masuk). */
const MAX_VIOLATIONS = 5;
const HEARTBEAT_GAP_MS = 180_000;

const courseWriteSchema = z.object({
  name: z.string().trim().min(3, "Nama mapel minimal 3 karakter").max(120),
  // Deskripsi opsional: form guru tidak mewajibkannya (kolom DB notNull → default "").
  description: z.string().trim().max(100_000).optional(),
  thumbnailUrl: imageUrlSchema,
  status: statusSchema.optional(),
  teacherId: z.string().uuid().optional(),
});

const examWriteSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().trim().min(3, "Judul ujian minimal 3 karakter").max(255),
  description: z.string().trim().max(100_000).optional(),
  durationMinutes: z.coerce.number().int().min(1).max(600),
  startAt: z.string(),
  endAt: z.string(),
  weight: z.coerce.number().int().min(0).max(1000).optional(),
  status: statusSchema.optional(),
  password: z.string().trim().max(64).optional(),
});

const questionWriteSchema = z.object({
  type: questionTypeSchema,
  // Teks opsional: soal boleh berupa gambar saja.
  text: z.string().trim().max(100_000).optional(),
  imageUrl: imageUrlSchema.optional().nullable(),
  multipleCorrect: z.boolean().optional(),
  score: z.coerce.number().min(0).max(1000).optional(),
  order: z.coerce.number().int().min(0).optional(),
  options: z
    .array(
      z.object({
        // Teks opsional: opsi boleh berupa gambar saja.
        text: z.string().trim().max(600).optional().default(""),
        imageUrl: imageUrlSchema.optional().nullable(),
        isCorrect: z.boolean().optional(),
        order: z.coerce.number().int().min(0).optional(),
      }),
    )
    .max(10)
    .optional(),
});

const answerSchema = z.object({
  questionId: z.string().uuid(),
  optionId: z.string().uuid().optional().nullable(),
  optionIds: z.array(z.string().uuid()).max(20).optional().nullable(),
  answerText: z.string().trim().max(100_000).optional().nullable(),
});

const essayGradeSchema = z.object({
  grades: z.array(z.object({ questionId: z.string().uuid(), score: z.coerce.number().min(0) })),
});

/* ------------------------------ Serializers ------------------------------ */

interface CourseWithTeacher {
  course: CourseRow;
  teacherName: string;
}

function serializeCourse(row: CourseWithTeacher) {
  return {
    id: row.course.id,
    name: row.course.name,
    teacherId: row.course.teacherId,
    teacherName: row.teacherName,
    description: row.course.description,
    thumbnailUrl: row.course.thumbnailUrl,
    status: row.course.status,
    createdAt: row.course.createdAt.toISOString(),
    updatedAt: row.course.updatedAt.toISOString(),
  };
}

function serializeExamBasic(
  exam: ExamRow,
  questionCount: number,
  studentStatus?: string | null,
  includePassword = false,
) {
  return {
    id: exam.id,
    courseId: exam.courseId,
    title: exam.title,
    description: exam.description,
    durationMinutes: exam.durationMinutes,
    startAt: exam.startAt.toISOString(),
    endAt: exam.endAt.toISOString(),
    weight: exam.weight,
    status: exam.status,
    questionCount,
    hasPassword: Boolean(exam.accessPassword),
    password: includePassword ? exam.accessPassword ?? null : undefined,
    studentStatus: studentStatus ?? null,
  };
}

interface QuestionWithOptions extends QuestionRow {
  options: OptionRow[];
}

function serializeQuestionFull(q: QuestionWithOptions) {
  return {
    id: q.id,
    type: q.type,
    text: q.text,
    imageUrl: q.imageUrl ?? null,
    multipleCorrect: q.multipleCorrect,
    score: q.score,
    order: q.order,
    options: q.options
      .sort((a, b) => a.order - b.order)
      .map((o) => ({
        id: o.id,
        text: o.text,
        imageUrl: o.imageUrl ?? null,
        order: o.order,
        isCorrect: o.isCorrect,
      })),
  };
}

function serializeQuestionPublic(q: QuestionWithOptions) {
  return {
    id: q.id,
    type: q.type,
    text: q.text,
    imageUrl: q.imageUrl ?? null,
    multipleCorrect: q.multipleCorrect,
    score: q.score,
    order: q.order,
    options: q.options
      .sort((a, b) => a.order - b.order)
      .map((o) => ({
        id: o.id,
        text: o.text,
        imageUrl: o.imageUrl ?? null,
        order: o.order,
      })),
  };
}

function serializeSession(session: ExamSessionRow) {
  return {
    id: session.id,
    examId: session.examId,
    status: session.status,
    violations: session.violations,
    startedAt: session.startedAt.toISOString(),
    endsAt: session.endsAt.toISOString(),
    submittedAt: session.submittedAt ? session.submittedAt.toISOString() : null,
  };
}

function serializeResult(result: ResultRow) {
  return {
    id: result.id,
    sessionId: result.sessionId,
    examId: result.examId,
    courseId: result.courseId,
    pgScore: result.pgScore,
    essayScore: result.essayScore,
    totalScore: result.totalScore,
    maxScore: result.maxScore,
    status: result.status,
    gradedAt: result.gradedAt ? result.gradedAt.toISOString() : null,
    createdAt: result.createdAt.toISOString(),
  };
}

function serializeResultWithNames(
  result: ResultRow,
  examTitle: string,
  courseName: string,
  courseId: string,
  courseThumbnailUrl: string,
) {
  return { ...serializeResult(result), examTitle, courseName, courseId, courseThumbnailUrl };
}

/* ------------------------------ Access helpers ------------------------------ */

async function canManageCourse(actor: Actor, courseId: string): Promise<CourseRow | null> {
  if (!actor) return null;
  const course = await db.query.courses.findFirst({ where: eq(courses.id, courseId) });
  if (!course) return null;
  if (actor.role === "admin") return course;
  if (actor.role === "teacher" && course.teacherId === actor.teacherId) return course;
  return null;
}

async function canManageExam(actor: Actor, examId: string): Promise<ExamRow | null> {
  if (!actor) return null;
  const exam = await db.query.exams.findFirst({ where: eq(exams.id, examId) });
  if (!exam) return null;
  if (actor.role === "admin") return exam;
  if (actor.role === "teacher") {
    if (exam.createdBy === actor.teacherId) return exam;
    const course = await db.query.courses.findFirst({ where: eq(courses.id, exam.courseId) });
    if (course && course.teacherId === actor.teacherId) return exam;
  }
  return null;
}

async function loadExamQuestions(examId: string): Promise<QuestionWithOptions[]> {
  return db.query.questions.findMany({
    where: eq(questions.examId, examId),
    orderBy: asc(questions.order),
    with: { options: { orderBy: asc(options.order) } },
  });
}

/* ------------------------- Export nilai (XLSX) ------------------------- */

interface ResultExportSource extends ResultExportRow {
  username: string;
  pgScore: number;
  essayScore: number;
  status: string;
  submittedAt: Date | null;
}

function safeSheetName(name: string): string {
  const clean = name.replace(/[\\/?*[\]:]/g, " ").trim() || "Tanpa kelas";
  return clean.slice(0, 31);
}

function uniqueSheetName(base: string, used: Set<string>): string {
  let name = base;
  for (let i = 2; used.has(name); i += 1) {
    const suffix = ` (${i})`;
    name = `${base.slice(0, 31 - suffix.length)}${suffix}`;
  }
  used.add(name);
  return name;
}

function safeFilePart(value: string): string {
  const clean = value
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return clean || "ujian";
}

async function buildResultsWorkbook(
  examTitle: string,
  courseName: string,
  rows: ResultExportSource[],
  sort: ResultSort,
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "LMS";
  wb.created = new Date();

  const byKelas = new Map<string, ResultExportSource[]>();
  for (const row of rows) {
    const key = row.kelas || "Tanpa kelas";
    const list = byKelas.get(key) ?? [];
    list.push(row);
    byKelas.set(key, list);
  }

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
  const generatedAt = `${dateFmt.format(new Date())} ${timeFmt.format(new Date())} WIB`;
  const usedNames = new Set<string>();

  for (const [kelas, kelasRows] of [...byKelas.entries()].sort(([a], [b]) =>
    a.localeCompare(b, "id"),
  )) {
    const ordered = sortResultRows(kelasRows, sort) as ResultExportSource[];
    const absen = assignAbsenNumbers(kelasRows);
    const ws = wb.addWorksheet(uniqueSheetName(safeSheetName(kelas), usedNames));

    ws.columns = [
      { width: 10 },
      { width: 34 },
      { width: 10 },
      { width: 22 },
      { width: 8 },
      { width: 8 },
      { width: 9 },
      { width: 9 },
      { width: 13 },
      { width: 16 },
      { width: 18 },
    ];

    ws.mergeCells(1, 1, 1, 11);
    const titleCell = ws.getCell("A1");
    titleCell.value = `NILAI UJIAN - ${examTitle}`;
    titleCell.font = { bold: true, size: 14, color: { argb: "FF013399" } };
    titleCell.alignment = { horizontal: "center", vertical: "middle" };
    ws.getRow(1).height = 24;

    ws.mergeCells(2, 1, 2, 11);
    const infoCell = ws.getCell("A2");
    infoCell.value = `Mapel: ${courseName} · Kelas: ${kelas} · ${ordered.length} siswa`;
    infoCell.font = { bold: true, size: 10 };
    infoCell.alignment = { horizontal: "center" };

    ws.mergeCells(3, 1, 3, 11);
    const generatedCell = ws.getCell("A3");
    generatedCell.value = `Diunduh: ${generatedAt}`;
    generatedCell.font = { size: 9, color: { argb: "FF64748B" } };
    generatedCell.alignment = { horizontal: "center" };

    const header = ws.getRow(4);
    header.values = [
      "No Absen",
      "Nama Siswa",
      "NIS",
      "Username",
      "PG",
      "Essay",
      "Total",
      "Maks",
      "Nilai (0-100)",
      "Status",
      "Waktu Submit",
    ];
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF013399" } };
    header.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    header.height = 28;

    for (const item of ordered) {
      const percent =
        item.maxScore > 0 ? Math.round((item.totalScore / item.maxScore) * 1000) / 10 : 0;
      const row = ws.addRow([
        absen.get(item.id) ?? "-",
        item.studentName,
        item.nis ?? "-",
        item.username,
        item.pgScore,
        item.essayScore,
        item.totalScore,
        item.maxScore,
        percent,
        item.status === "PENDING_ESSAY" ? "Perlu Koreksi" : "Terverifikasi",
        item.submittedAt
          ? `${dateFmt.format(item.submittedAt)} ${timeFmt.format(item.submittedAt)}`
          : "-",
      ]);
      row.alignment = { vertical: "middle" };
      for (const col of [1, 5, 6, 7, 8, 9]) {
        row.getCell(col).alignment = { horizontal: "right", vertical: "middle" };
        row.getCell(col).numFmt = col === 9 ? "0.0" : "0.##";
      }
    }

    if (ordered.length > 0) {
      ws.autoFilter = {
        from: { row: 4, column: 1 },
        to: { row: 4 + ordered.length, column: 11 },
      };
    }
    ws.views = [{ state: "frozen", ySplit: 4 }];
  }

  return (await wb.xlsx.writeBuffer()) as unknown as Buffer;
}

/* ------------------------------ Routes ------------------------------ */

export async function examRoutes(app: FastifyInstance): Promise<void> {
  /* ============================== Mapel (courses) ============================== */

  app.get("/api/courses", async (request, reply) => {
    await dbReady;
    const actor = requireActor(request, reply);
    if (!actor) return;

    let rows: CourseWithTeacher[];
    if (actor.role === "admin") {
      rows = await db
        .select({ course: courses, teacherName: teachers.name })
        .from(courses)
        .innerJoin(teachers, eq(courses.teacherId, teachers.id))
        .orderBy(desc(courses.createdAt));
    } else if (actor.role === "teacher") {
      rows = await db
        .select({ course: courses, teacherName: teachers.name })
        .from(courses)
        .innerJoin(teachers, eq(courses.teacherId, teachers.id))
        .where(eq(courses.teacherId, actor.teacherId))
        .orderBy(desc(courses.createdAt));
    } else {
      rows = await db
        .select({ course: courses, teacherName: teachers.name })
        .from(courses)
        .innerJoin(teachers, eq(courses.teacherId, teachers.id))
        .where(eq(courses.status, "PUBLISHED"))
        .orderBy(desc(courses.createdAt));
    }
    return reply.send(rows.map(serializeCourse));
  });

  app.get("/api/courses/:id", async (request, reply) => {
    await dbReady;
    const actor = requireActor(request, reply);
    if (!actor) return;
    const { id } = request.params as { id: string };

    const rows = await db
      .select({ course: courses, teacherName: teachers.name })
      .from(courses)
      .innerJoin(teachers, eq(courses.teacherId, teachers.id))
      .where(eq(courses.id, id))
      .limit(1);
    const row = rows[0];
    if (!row) return reply.code(404).send({ error: "Mapel tidak ditemukan" });
    if (actor.role === "student" && row.course.status !== "PUBLISHED") {
      return reply.code(404).send({ error: "Mapel tidak ditemukan" });
    }
    return reply.send(serializeCourse(row));
  });

  app.post(
    "/api/courses",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });

      const parse = courseWriteSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
      }
      const body = parse.data;
      let teacherId = body.teacherId;
      if (actor.role === "teacher") {
        teacherId = actor.teacherId;
      } else if (!teacherId) {
        return reply.code(400).send({ error: "teacherId wajib diisi oleh admin" });
      }

      const [row] = await db
        .insert(courses)
        .values({
          name: sanitizePlainText(body.name),
          teacherId,
          description: sanitizePlainText(body.description ?? ""),
          thumbnailUrl: body.thumbnailUrl,
          status: body.status ?? "DRAFT",
        })
        .returning();
      if (!row) return reply.code(500).send({ error: "Gagal menyimpan mapel" });

      const teacher = await db.query.teachers.findFirst({ where: eq(teachers.id, teacherId) });
      return reply.code(201).send(serializeCourse({ course: row, teacherName: teacher?.name ?? "" }));
    },
  );

  app.put(
    "/api/courses/:id",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { id } = request.params as { id: string };

      const existing = await canManageCourse(actor, id);
      if (!existing) return reply.code(403).send({ error: "Anda tidak berhak mengubah mapel ini" });

      const parse = courseWriteSchema.partial().safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
      }
      const body = parse.data;

      const [row] = await db
        .update(courses)
        .set({
          name: body.name != null ? sanitizePlainText(body.name) : existing.name,
          description:
            body.description != null ? sanitizePlainText(body.description) : existing.description,
          thumbnailUrl: body.thumbnailUrl ?? existing.thumbnailUrl,
          status: body.status ?? existing.status,
          updatedAt: new Date(),
        })
        .where(eq(courses.id, existing.id))
        .returning();
      if (!row) return reply.code(404).send({ error: "Mapel tidak ditemukan" });

      const teacher = await db.query.teachers.findFirst({ where: eq(teachers.id, row.teacherId) });
      return reply.send(serializeCourse({ course: row, teacherName: teacher?.name ?? "" }));
    },
  );

  app.delete(
    "/api/courses/:id",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { id } = request.params as { id: string };

      const existing = await canManageCourse(actor, id);
      if (!existing) return reply.code(403).send({ error: "Anda tidak berhak menghapus mapel ini" });
      await db.delete(courses).where(eq(courses.id, existing.id));
      return reply.send({ ok: true });
    },
  );

  /* ============================== Ujian (exams) ============================== */

  app.get("/api/courses/:id/exams", async (request, reply) => {
    await dbReady;
    const actor = requireActor(request, reply);
    if (!actor) return;
    const { id } = request.params as { id: string };

    const course = await db.query.courses.findFirst({ where: eq(courses.id, id) });
    if (!course) return reply.code(404).send({ error: "Mapel tidak ditemukan" });
    if (actor.role === "teacher" && course.teacherId !== actor.teacherId) {
      return reply.code(403).send({ error: "Anda tidak berhak melihat ujian mapel ini" });
    }
    if (actor.role === "student" && course.status !== "PUBLISHED") {
      return reply.code(404).send({ error: "Mapel tidak ditemukan" });
    }

    let list: ExamRow[];
    if (actor.role === "student") {
      list = await db.query.exams.findMany({
        where: and(eq(exams.courseId, id), eq(exams.status, "PUBLISHED")),
        orderBy: asc(exams.startAt),
      });
    } else {
      list = await db.query.exams.findMany({
        where: eq(exams.courseId, id),
        orderBy: asc(exams.startAt),
      });
    }

    const examIds = list.map((e) => e.id);
    let counts = new Map<string, number>();
    if (examIds.length > 0) {
      const qs = await db
        .select({ examId: questions.examId })
        .from(questions)
        .where(inArray(questions.examId, examIds));
      counts = new Map();
      for (const q of qs) counts.set(q.examId, (counts.get(q.examId) ?? 0) + 1);
    }

    let statusByExam = new Map<string, string>();
    if (actor.role === "student" && examIds.length > 0) {
      const sessions = await db.query.examSessions.findMany({
        where: and(
          eq(examSessions.studentId, actor.studentId),
          inArray(examSessions.examId, examIds),
        ),
      });
      statusByExam = new Map(sessions.map((s) => [s.examId, s.status]));
    }

    return reply.send(
      list.map((e) =>
        serializeExamBasic(
          e,
          counts.get(e.id) ?? 0,
          actor.role === "student" ? (statusByExam.get(e.id) ?? null) : undefined,
          actor.role !== "student",
        ),
      ),
    );
  });

  app.post(
    "/api/exams",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });

      const parse = examWriteSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
      }
      const body = parse.data;

      const course = await canManageCourse(actor, body.courseId);
      if (!course) return reply.code(403).send({ error: "Anda tidak berhak membuat ujian di mapel ini" });

      const startAt = new Date(body.startAt);
      const endAt = new Date(body.endAt);
      if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
        return reply.code(400).send({ error: "Format waktu tidak valid" });
      }
      if (endAt <= startAt) {
        return reply.code(400).send({ error: "Jam selesai harus setelah jam mulai" });
      }

      const [row] = await db
        .insert(exams)
        .values({
          courseId: course.id,
          title: sanitizePlainText(body.title),
          description: body.description ? sanitizePlainText(body.description) : null,
          durationMinutes: body.durationMinutes,
          startAt,
          endAt,
          weight: body.weight ?? 100,
          status: body.status ?? "DRAFT",
          accessPassword: body.password?.trim() || null,
          createdBy: actor.role === "teacher" ? actor.teacherId : course.teacherId,
        })
        .returning();
      if (!row) return reply.code(500).send({ error: "Gagal menyimpan ujian" });

      return reply.code(201).send(serializeExamBasic(row, 0, undefined, true));
    },
  );

  app.get("/api/exams/:id", async (request, reply) => {
    await dbReady;
    const actor = requireActor(request, reply);
    if (!actor) return;
    const { id } = request.params as { id: string };

    const exam = await db.query.exams.findFirst({ where: eq(exams.id, id) });
    if (!exam) return reply.code(404).send({ error: "Ujian tidak ditemukan" });

    if (actor.role === "admin" || actor.role === "teacher") {
      const managed = await canManageExam(actor, id);
      if (!managed) return reply.code(403).send({ error: "Anda tidak berhak melihat ujian ini" });
      const qs = await loadExamQuestions(id);
      const course = await db.query.courses.findFirst({ where: eq(courses.id, exam.courseId) });
      return reply.send({
        ...serializeExamBasic(exam, qs.length, undefined, true),
        courseName: course?.name ?? "",
        questions: qs.map(serializeQuestionFull),
      });
    }

    // siswa: hanya metadata
    if (exam.status !== "PUBLISHED") {
      return reply.code(404).send({ error: "Ujian tidak ditemukan" });
    }
    const qs = await loadExamQuestions(id);
    return reply.send({
      ...serializeExamBasic(exam, qs.length),
      courseName: "",
      questions: [],
    });
  });

  app.put(
    "/api/exams/:id",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { id } = request.params as { id: string };

      const existing = await canManageExam(actor, id);
      if (!existing) return reply.code(403).send({ error: "Anda tidak berhak mengubah ujian ini" });

      const parse = examWriteSchema.partial().safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
      }
      const body = parse.data;

      let startAt = existing.startAt;
      let endAt = existing.endAt;
      if (body.startAt || body.endAt) {
        startAt = body.startAt ? new Date(body.startAt) : existing.startAt;
        endAt = body.endAt ? new Date(body.endAt) : existing.endAt;
        if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
          return reply.code(400).send({ error: "Format waktu tidak valid" });
        }
        if (endAt <= startAt) {
          return reply.code(400).send({ error: "Jam selesai harus setelah jam mulai" });
        }
      }

      const [row] = await db
        .update(exams)
        .set({
          courseId: body.courseId ?? existing.courseId,
          title: body.title != null ? sanitizePlainText(body.title) : existing.title,
          description:
            body.description != null ? sanitizePlainText(body.description) : existing.description,
          durationMinutes: body.durationMinutes ?? existing.durationMinutes,
          startAt,
          endAt,
          weight: body.weight ?? existing.weight,
          status: body.status ?? existing.status,
          accessPassword: body.password != null ? (body.password.trim() || null) : existing.accessPassword,
          updatedAt: new Date(),
        })
        .where(eq(exams.id, existing.id))
        .returning();
      if (!row) return reply.code(404).send({ error: "Ujian tidak ditemukan" });

      const qs = await loadExamQuestions(id);
      return reply.send(serializeExamBasic(row, qs.length));
    },
  );

  app.delete(
    "/api/exams/:id",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { id } = request.params as { id: string };

      const existing = await canManageExam(actor, id);
      if (!existing) return reply.code(403).send({ error: "Anda tidak berhak menghapus ujian ini" });
      await db.delete(exams).where(eq(exams.id, existing.id));
      return reply.send({ ok: true });
    },
  );

  /* ============================== Soal (questions) ============================== */

  app.post(
    "/api/exams/:id/questions",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { id } = request.params as { id: string };

      const exam = await canManageExam(actor, id);
      if (!exam) return reply.code(403).send({ error: "Anda tidak berhak mengelola soal ini" });

      const parse = questionWriteSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
      }
      const body = parse.data;

      const multipleCorrect = body.type === "PG" && body.multipleCorrect === true;
      if (body.type === "ESSAY" && ((body.options?.length ?? 0) > 0 || body.multipleCorrect === true)) {
        return reply.code(400).send({ error: "Soal essay tidak boleh memiliki opsi pilihan ganda" });
      }
      const contentInvalid = validateQuestionContent(body.text, body.imageUrl);
      if (contentInvalid) return reply.code(400).send({ error: contentInvalid });
      const invalid = body.type === "PG" ? validatePgOptions(body.options, multipleCorrect) : null;
      if (invalid) return reply.code(400).send({ error: invalid });

      const [qrow] = await db
        .insert(questions)
        .values({
          examId: exam.id,
          type: body.type,
          text: sanitizePlainText(body.text ?? ""),
          imageUrl: body.imageUrl ?? null,
          multipleCorrect,
          score: body.score ?? 1,
          order: body.order ?? 0,
        })
        .returning();
      if (!qrow) return reply.code(500).send({ error: "Gagal menyimpan soal" });

      let optionRows: OptionRow[] = [];
      if (body.options && body.options.length > 0) {
        optionRows = await db
          .insert(options)
          .values(
            body.options.map((o, i) => ({
              questionId: qrow.id,
              text: sanitizePlainText(o.text ?? ""),
              imageUrl: o.imageUrl ?? null,
              isCorrect: Boolean(o.isCorrect),
              order: o.order ?? i,
            })),
          )
          .returning();
      }

      return reply
        .code(201)
        .send(serializeQuestionFull({ ...qrow, options: optionRows }));
    },
  );

  app.put(
    "/api/questions/:id",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { id } = request.params as { id: string };

      const existingQ = await db.query.questions.findFirst({
        where: eq(questions.id, id),
        with: { options: { orderBy: asc(options.order) } },
      });
      if (!existingQ) return reply.code(404).send({ error: "Soal tidak ditemukan" });
      const exam = await canManageExam(actor, existingQ.examId);
      if (!exam) return reply.code(403).send({ error: "Anda tidak berhak mengubah soal ini" });

      const parse = questionWriteSchema.partial().safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
      }
      const body = parse.data;

      const nextType = body.type ?? existingQ.type;
      const nextOptions = body.options;
      const nextMultiple = nextType === "PG" && (body.multipleCorrect ?? existingQ.multipleCorrect);
      if (nextType === "ESSAY" && ((nextOptions?.length ?? 0) > 0 || body.multipleCorrect === true)) {
        return reply.code(400).send({ error: "Soal essay tidak boleh memiliki opsi pilihan ganda" });
      }
      const nextText = body.text != null ? body.text : existingQ.text;
      const nextImage = body.imageUrl !== undefined ? body.imageUrl : existingQ.imageUrl;
      const contentInvalid = validateQuestionContent(nextText, nextImage);
      if (contentInvalid) return reply.code(400).send({ error: contentInvalid });
      const invalid = nextType === "PG" ? validatePgOptions(nextOptions ?? existingQ.options, nextMultiple) : null;
      if (invalid) return reply.code(400).send({ error: invalid });

      const [qrow] = await db
        .update(questions)
        .set({
          type: nextType,
          text: sanitizePlainText(nextText),
          imageUrl: nextImage,
          multipleCorrect: nextMultiple,
          score: body.score ?? existingQ.score,
          order: body.order ?? existingQ.order,
        })
        .where(eq(questions.id, existingQ.id))
        .returning();
      if (!qrow) return reply.code(404).send({ error: "Soal tidak ditemukan" });

      if (nextOptions !== undefined) {
        /* Jangan hapus+buat ulang opsi: ID opsi dipakai jawaban siswa yang
           sedang berjalan. Hapus-lalu-insert membuat semua jawaban itu
           menunjuk ID lama (400 saat menyimpan, atau NULL karena onDelete
           set null). Perbarui baris lama di tempat, sisipkan hanya opsi baru. */
        const existingOptions = await db.query.options.findMany({
          where: eq(options.questionId, existingQ.id),
          orderBy: asc(options.order),
        });
        for (const [i, o] of nextOptions.entries()) {
          const values = {
            text: sanitizePlainText(o.text ?? ""),
            imageUrl: o.imageUrl ?? null,
            isCorrect: Boolean(o.isCorrect),
            order: o.order ?? i,
          };
          const current = existingOptions[i];
          if (current) {
            await db.update(options).set(values).where(eq(options.id, current.id));
          } else {
            await db.insert(options).values({ questionId: qrow.id, ...values });
          }
        }
        const removed = existingOptions.slice(nextOptions.length).map((o) => o.id);
        if (removed.length > 0) {
          await db.delete(options).where(inArray(options.id, removed));
        }
      }

      const refreshed = await db.query.questions.findFirst({
        where: eq(questions.id, qrow.id),
        with: { options: { orderBy: asc(options.order) } },
      });
      return reply.send(serializeQuestionFull(refreshed!));
    },
  );

  app.delete(
    "/api/questions/:id",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { id } = request.params as { id: string };

      const existingQ = await db.query.questions.findFirst({ where: eq(questions.id, id) });
      if (!existingQ) return reply.code(404).send({ error: "Soal tidak ditemukan" });
      const exam = await canManageExam(actor, existingQ.examId);
      if (!exam) return reply.code(403).send({ error: "Anda tidak berhak menghapus soal ini" });
      await db.delete(questions).where(eq(questions.id, existingQ.id));
      return reply.send({ ok: true });
    },
  );

  /* ============================== Sesi & pengerjaan siswa ============================== */

  app.post(
    "/api/exams/:id/start",
    { preHandler: requireStudent },
    async (request, reply) => {
      await dbReady;
      const { id } = request.params as { id: string };
      const studentId = request.student!.userId;

      const exam = await db.query.exams.findFirst({ where: eq(exams.id, id) });
      if (!exam) return reply.code(404).send({ error: "Ujian tidak ditemukan" });

      const now = new Date();
      const body = (request.body ?? {}) as { deviceId?: string; password?: string };
      const deviceId = String(body.deviceId ?? "unknown").slice(0, 120);

      /* Sesi ACTIVE yang sudah dimulai tetap boleh dilanjutkan walau jadwal
         ujian (exam.endAt) sudah lewat atau ujian di-unpublish guru: batasnya
         session.endsAt. Tanpa ini, siswa yang refresh di menit terakhir
         terkunci dari sesinya sendiri ("ujian tidak tersedia"). */
      const existing = await db.query.examSessions.findFirst({
        where: and(
          eq(examSessions.studentId, studentId),
          eq(examSessions.examId, exam.id),
          eq(examSessions.status, "ACTIVE"),
        ),
      });

      if (existing) {
        if (existing.deviceId !== deviceId) {
          return reply.code(409).send({
            error: "Sesi ujian sudah aktif di perangkat lain. Keluar dari perangkat lain atau tunggu hingga sesi berakhir.",
          });
        }
        if (now > existing.endsAt) {
          await finalizeSession(existing, "EXPIRED", now);
          return reply.code(409).send({ error: "Waktu pengerjaan sudah habis" });
        }
        return reply.send(await buildExamPayload(existing.id, studentId, now));
      }

      if (exam.status !== "PUBLISHED") {
        return reply.code(403).send({ error: "Ujian belum dipublikasikan" });
      }
      if (now < exam.startAt) {
        return reply.code(409).send({ error: "Ujian belum dimulai" });
      }
      if (now > exam.endAt) {
        return reply.code(409).send({ error: "Ujian sudah berakhir" });
      }

      const completed = await db.query.examSessions.findFirst({
        where: and(
          eq(examSessions.studentId, studentId),
          eq(examSessions.examId, exam.id),
          inArray(examSessions.status, ["SUBMITTED", "EXPIRED", "LOCKED"]),
        ),
      });
      if (completed) {
        return reply.code(409).send({ error: "Anda sudah pernah mengerjakan ujian ini." });
      }

      if (exam.accessPassword) {
        const entered = String(body.password ?? "").trim();
        if (entered !== exam.accessPassword) {
          return reply.code(403).send({ error: "Kode akses ujian salah." });
        }
      }

      const endsAt = new Date(now.getTime() + exam.durationMinutes * 60_000);
      const [session] = await db
        .insert(examSessions)
        .values({ studentId, examId: exam.id, deviceId, endsAt })
        .returning();
      if (!session) return reply.code(500).send({ error: "Gagal memulai ujian" });

      return reply.send(await buildExamPayload(session.id, studentId, now));
    },
  );

  app.get(
    "/api/exams/sessions/:sessionId",
    { preHandler: requireStudent },
    async (request, reply) => {
      await dbReady;
      const { sessionId } = request.params as { sessionId: string };
      const session = await db.query.examSessions.findFirst({
        where: eq(examSessions.id, sessionId),
      });
      if (!session || session.studentId !== request.student!.userId) {
        return reply.code(404).send({ error: "Sesi tidak ditemukan" });
      }
      if (session.status === "SUBMITTED" || session.status === "EXPIRED" || session.status === "LOCKED") {
        const result =
          (await db.query.results.findFirst({ where: eq(results.sessionId, session.id) })) ??
          (await finalizeSession(session, session.status, new Date()));
        if (result) {
          return reply.send({ session: serializeSession(session), result: serializeResult(result), submitted: true });
        }
      }
      const payload = await buildExamPayload(session.id, request.student!.userId, new Date());
      if (!payload) return reply.code(404).send({ error: "Sesi tidak ditemukan" });
      return reply.send({ ...payload, submitted: false });
    },
  );

  app.post(
    "/api/exams/sessions/:sessionId/answers",
    { preHandler: requireStudent },
    async (request, reply) => {
      await dbReady;
      const { sessionId } = request.params as { sessionId: string };
      const session = await db.query.examSessions.findFirst({
        where: eq(examSessions.id, sessionId),
      });
      if (!session || session.studentId !== request.student!.userId) {
        return reply.code(404).send({ error: "Sesi tidak ditemukan" });
      }
      if (session.status !== "ACTIVE") {
        return reply.code(409).send({ error: "Sesi ujian sudah selesai" });
      }
      const now = new Date();
      if (now > session.endsAt) {
        await finalizeSession(session, "EXPIRED", now);
        return reply.code(409).send({ error: "Waktu pengerjaan sudah habis" });
      }

      const parse = answerSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
      }
      const body = parse.data;

      const question = await db.query.questions.findFirst({
        where: and(eq(questions.id, body.questionId), eq(questions.examId, session.examId)),
        with: { options: true },
      });
      if (!question) return reply.code(400).send({ error: "Soal tidak valid" });

      const validOptionIds = new Set(question.options.map((o) => o.id));
      let optionId: string | null = null;
      let optionIds: string[] | null = null;
      let answerText: string | null = null;

      if (question.type === "PG") {
        if (question.multipleCorrect) {
          if (body.optionIds != null && body.optionId != null) {
            return reply.code(400).send({ error: "Kirim optionIds atau optionId, bukan keduanya" });
          }
          const picked = Array.isArray(body.optionIds)
            ? [...new Set(body.optionIds)]
            : body.optionId
              ? [body.optionId]
              : [];
          if (picked.some((id) => !validOptionIds.has(id))) {
            return reply.code(400).send({ error: "Opsi jawaban tidak valid" });
          }
          optionIds = picked.length > 0 ? picked : null;
        } else {
          if (body.optionIds != null && body.optionIds.length > 0) {
            return reply.code(400).send({ error: "Soal ini hanya menerima satu opsi jawaban" });
          }
          if (body.optionId && !validOptionIds.has(body.optionId)) {
            return reply.code(400).send({ error: "Opsi jawaban tidak valid" });
          }
          optionId = body.optionId ?? null;
        }
      } else {
        if (body.optionId != null || (body.optionIds != null && body.optionIds.length > 0)) {
          return reply.code(400).send({ error: "Soal essay tidak menerima opsi jawaban" });
        }
        answerText = body.answerText ?? null;
      }

      await db
        .insert(studentAnswers)
        .values({ sessionId, questionId: question.id, optionId, optionIds, answerText })
        .onConflictDoUpdate({
          target: [studentAnswers.sessionId, studentAnswers.questionId],
          set: { optionId, optionIds, answerText, answeredAt: new Date() },
        });

      return reply.send({ ok: true });
    },
  );

  app.post(
    "/api/exams/sessions/:sessionId/submit",
    { preHandler: requireStudent },
    async (request, reply) => {
      await dbReady;
      const { sessionId } = request.params as { sessionId: string };
      const session = await db.query.examSessions.findFirst({
        where: eq(examSessions.id, sessionId),
      });
      if (!session || session.studentId !== request.student!.userId) {
        return reply.code(404).send({ error: "Sesi tidak ditemukan" });
      }

      if (session.status === "SUBMITTED" || session.status === "EXPIRED" || session.status === "LOCKED") {
        const existing = await db.query.results.findFirst({ where: eq(results.sessionId, session.id) });
        if (existing) return reply.send(serializeResult(existing));
        /* Sesi bisa ditandai EXPIRED oleh heartbeat/start tanpa sempat dinilai.
           Nilai sekarang supaya hasil tidak hilang dan siswa tidak terjebak 409. */
        const healed = await finalizeSession(session, session.status, new Date());
        if (healed) return reply.send(serializeResult(healed));
        return reply.code(409).send({ error: "Sesi ujian sudah selesai" });
      }

      const now = new Date();
      const result = await finalizeSession(
        session,
        now > session.endsAt ? "EXPIRED" : "SUBMITTED",
        now,
      );
      if (!result) return reply.code(500).send({ error: "Gagal menyimpan hasil ujian" });
      return reply.send(serializeResult(result));
    },
  );

  /* Dipanggil klien tiap terdeteksi keluar halaman (tab switch, app switch,
     back, dll). Server yang menghitung; pelanggaran ke-5 langsung mengunci &
     menilai sesi sehingga tidak bisa diakali dengan refresh. */
  app.post(
    "/api/exams/sessions/:sessionId/violation",
    { preHandler: requireStudent },
    async (request, reply) => {
      await dbReady;
      const { sessionId } = request.params as { sessionId: string };
      const session = await db.query.examSessions.findFirst({
        where: eq(examSessions.id, sessionId),
      });
      if (!session || session.studentId !== request.student!.userId) {
        return reply.code(404).send({ error: "Sesi tidak ditemukan" });
      }
      if (session.status !== "ACTIVE") {
        return reply.send({
          violations: session.violations,
          locked: session.status === "LOCKED",
        });
      }

      const now = new Date();
      /* Atomic increment: dua laporan yang datang bersamaan tidak boleh
         saling menimpa (lost update), karena hitungan ini menentukan lock. */
      const [updated] = await db
        .update(examSessions)
        .set({ violations: sql`${examSessions.violations} + 1`, lastSeenAt: now })
        .where(and(eq(examSessions.id, session.id), eq(examSessions.status, "ACTIVE")))
        .returning();
      if (!updated) {
        const latest = await db.query.examSessions.findFirst({
          where: eq(examSessions.id, session.id),
        });
        return reply.send({
          violations: latest?.violations ?? session.violations,
          locked: latest?.status === "LOCKED",
        });
      }

      const locked = updated.violations >= MAX_VIOLATIONS;
      if (locked) {
        await finalizeSession(updated, "LOCKED", now);
      }
      return reply.send({ violations: updated.violations, locked });
    },
  );

  app.post(
    "/api/exams/sessions/:sessionId/heartbeat",
    { preHandler: requireStudent },
    async (request, reply) => {
      await dbReady;
      const { sessionId } = request.params as { sessionId: string };
      const session = await db.query.examSessions.findFirst({
        where: eq(examSessions.id, sessionId),
      });
      if (!session || session.studentId !== request.student!.userId) {
        return reply.code(404).send({ error: "Sesi tidak ditemukan" });
      }
      const now = new Date();
      if (session.status === "ACTIVE" && now > session.endsAt) {
        await finalizeSession(session, "EXPIRED", now);
        return reply.send({ expired: true, serverTime: now.toISOString() });
      }

      let violations = session.violations;
      let locked = session.status === "LOCKED";
      if (session.status === "ACTIVE") {
        /* Timer browser berhenti saat app di latar belakang (iOS/Android).
           Jeda heartbeat yang panjang = siswa keluar halaman. Ini satu-satunya
           sinyal anti-cheat yang tidak bisa dimatikan dari sisi klien. */
        const gap = now.getTime() - session.lastSeenAt.getTime();
        if (gap > HEARTBEAT_GAP_MS) {
          const [updated] = await db
            .update(examSessions)
            .set({ violations: sql`${examSessions.violations} + 1`, lastSeenAt: now })
            .where(and(eq(examSessions.id, session.id), eq(examSessions.status, "ACTIVE")))
            .returning();
          if (updated) {
            violations = updated.violations;
            if (violations >= MAX_VIOLATIONS) {
              await finalizeSession(updated, "LOCKED", now);
              locked = true;
            }
          } else {
            const latest = await db.query.examSessions.findFirst({
              where: eq(examSessions.id, session.id),
            });
            violations = latest?.violations ?? violations;
            locked = latest?.status === "LOCKED";
          }
        } else {
          await db
            .update(examSessions)
            .set({ lastSeenAt: now })
            .where(and(eq(examSessions.id, session.id), eq(examSessions.status, "ACTIVE")));
        }
      }
      return reply.send({
        expired: session.status !== "ACTIVE",
        violations,
        locked,
        serverTime: now.toISOString(),
        endsAt: session.endsAt.toISOString(),
      });
    },
  );

  /* ============================== Hasil & koreksi ============================== */

  app.get(
    "/api/students/me/results",
    { preHandler: requireStudent },
    async (request, reply) => {
      await dbReady;
      const rows = await db
        .select({
          result: results,
          examTitle: exams.title,
          courseName: courses.name,
          courseId: courses.id,
          courseThumbnailUrl: courses.thumbnailUrl,
        })
        .from(results)
        .innerJoin(exams, eq(results.examId, exams.id))
        .innerJoin(courses, eq(results.courseId, courses.id))
        .where(eq(results.studentId, request.student!.userId))
        .orderBy(desc(results.createdAt));
      return reply.send(
        rows.map((r) =>
          serializeResultWithNames(r.result, r.examTitle, r.courseName, r.courseId, r.courseThumbnailUrl),
        ),
      );
    },
  );

  app.get(
    "/api/exams/:id/results",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { id } = request.params as { id: string };

      const exam = await canManageExam(actor, id);
      if (!exam) return reply.code(403).send({ error: "Anda tidak berhak melihat hasil ujian ini" });

      const rows = await db
        .select({
          result: results,
          studentName: users.name,
          username: users.username,
          kelas: users.kelas,
          nis: users.nis,
          studentId: users.id,
          sessionStatus: examSessions.status,
          submittedAt: examSessions.submittedAt,
        })
        .from(results)
        .innerJoin(users, eq(results.studentId, users.id))
        .innerJoin(examSessions, eq(results.sessionId, examSessions.id))
        .where(eq(results.examId, id))
        .orderBy(desc(results.totalScore), desc(results.pgScore));

      return reply.send(
        rows.map((r) => ({
          ...serializeResult(r.result),
          studentName: r.studentName,
          username: r.username,
          kelas: r.kelas,
          nis: r.nis,
          studentId: r.studentId,
          sessionStatus: r.sessionStatus,
          submittedAt: r.submittedAt ? r.submittedAt.toISOString() : null,
        })),
      );
    },
  );

  app.get(
    "/api/exams/:id/results/export",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { id } = request.params as { id: string };

      const exam = await canManageExam(actor, id);
      if (!exam) return reply.code(403).send({ error: "Anda tidak berhak mengunduh hasil ujian ini" });

      const parse = z
        .object({
          kelas: z.string().trim().min(1).max(80).optional(),
          sort: z.enum(["absen", "tertinggi", "terendah", "nama"]).optional().default("absen"),
        })
        .safeParse(request.query);
      if (!parse.success) return reply.code(400).send({ error: "Parameter tidak valid" });

      const where = parse.data.kelas
        ? and(eq(results.examId, id), eq(users.kelas, parse.data.kelas))
        : eq(results.examId, id);

      const rows = await db
        .select({
          result: results,
          studentName: users.name,
          username: users.username,
          kelas: users.kelas,
          nis: users.nis,
          submittedAt: examSessions.submittedAt,
        })
        .from(results)
        .innerJoin(users, eq(results.studentId, users.id))
        .innerJoin(examSessions, eq(results.sessionId, examSessions.id))
        .where(where);

      if (rows.length === 0) {
        return reply.code(404).send({ error: "Belum ada hasil ujian untuk kelas ini" });
      }

      const course = await db.query.courses.findFirst({ where: eq(courses.id, exam.courseId) });
      const buffer = await buildResultsWorkbook(
        exam.title,
        course?.name ?? "-",
        rows.map((r) => ({
          id: r.result.id,
          studentName: r.studentName,
          nis: r.nis,
          kelas: r.kelas,
          totalScore: r.result.totalScore,
          maxScore: r.result.maxScore,
          username: r.username,
          pgScore: r.result.pgScore,
          essayScore: r.result.essayScore,
          status: r.result.status,
          submittedAt: r.submittedAt,
        })),
        parse.data.sort,
      );

      const filename = `nilai-${safeFilePart(exam.title)}${
        parse.data.kelas ? `-${safeFilePart(parse.data.kelas)}` : ""
      }-${new Date().toISOString().slice(0, 10)}.xlsx`;
      reply.header(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      reply.header("Content-Disposition", `attachment; filename="${filename}"`);
      return reply.send(buffer);
    },
  );

  app.get(
    "/api/exams/:id/results/:resultId/answers",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { id, resultId } = request.params as { id: string; resultId: string };

      const exam = await canManageExam(actor, id);
      if (!exam) return reply.code(403).send({ error: "Anda tidak berhak melihat jawaban ini" });

      const result = await db.query.results.findFirst({ where: eq(results.id, resultId) });
      if (!result || result.examId !== exam.id) {
        return reply.code(404).send({ error: "Hasil tidak ditemukan" });
      }

      const qs = await loadExamQuestions(exam.id);
      const answers = await db.query.studentAnswers.findMany({
        where: eq(studentAnswers.sessionId, result.sessionId),
      });
      const answerByQ = new Map(answers.map((a) => [a.questionId, a]));

      return reply.send(
        qs.map((q) => {
          const a = answerByQ.get(q.id);
          return {
            questionId: q.id,
            type: q.type,
            text: q.text,
            imageUrl: q.imageUrl ?? null,
            multipleCorrect: q.multipleCorrect,
            score: q.score,
            answerText: a?.answerText ?? null,
            optionId: a?.optionId ?? null,
            optionIds: a?.optionIds ?? null,
            gradedScore: a?.score ?? null,
            correctOptionId: q.options.find((o) => o.isCorrect)?.id ?? null,
            correctOptionIds:
              q.type === "PG" && q.multipleCorrect
                ? q.options.filter((o) => o.isCorrect).map((o) => o.id)
                : null,
            options: q.options.map((o) => ({
              id: o.id,
              text: o.text,
              imageUrl: o.imageUrl ?? null,
              order: o.order,
              isCorrect: o.isCorrect,
            })),
          };
        }),
      );
    },
  );

  app.put(
    "/api/results/:resultId/essay",
    { preHandler: requireTeacherOrAdmin },
    async (request, reply) => {
      await dbReady;
      const actor = resolveActor(request);
      if (!actor) return reply.code(401).send({ error: "Unauthorized" });
      const { resultId } = request.params as { resultId: string };

      const result = await db.query.results.findFirst({ where: eq(results.id, resultId) });
      if (!result) return reply.code(404).send({ error: "Hasil tidak ditemukan" });

      const exam = await canManageExam(actor, result.examId);
      if (!exam) return reply.code(403).send({ error: "Anda tidak berhak mengoreksi hasil ini" });

      const parse = essayGradeSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
      }

      const essayQs = await db.query.questions.findMany({
        where: and(eq(questions.examId, exam.id), eq(questions.type, "ESSAY")),
      });
      const maxByQ = new Map(essayQs.map((q) => [q.id, q.score]));
      const ansRows = await db.query.studentAnswers.findMany({
        where: and(
          eq(studentAnswers.sessionId, result.sessionId),
          inArray(studentAnswers.questionId, essayQs.map((q) => q.id)),
        ),
      });
      const answerByQ = new Map(ansRows.map((a) => [a.questionId, a]));

      let essayScore = 0;
      for (const g of parse.data.grades) {
        const max = maxByQ.get(g.questionId);
        const answer = answerByQ.get(g.questionId);
        if (max == null || !answer) continue;
        const clamped = Math.min(Math.max(g.score, 0), max);
        await db
          .update(studentAnswers)
          .set({ score: clamped })
          .where(eq(studentAnswers.id, answer.id));
        essayScore += clamped;
      }

      const totalScore = composeFinalScore(result.pgScore, essayScore);
      const [updated] = await db
        .update(results)
        .set({
          essayScore,
          totalScore,
          status: "GRADED",
          gradedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(results.id, result.id))
        .returning();
      return reply.send(serializeResult(updated!));
    },
  );
}

/* ------------------------------ Payload pengerjaan ------------------------------ */

/** Kunci sesi lalu hitung nilai sekali saja (submit manual, timeout, atau
 *  pelanggaran). Idempoten: hasil yang sudah ada dikembalikan apa adanya. */
async function finalizeSession(
  session: ExamSessionRow,
  status: "SUBMITTED" | "EXPIRED" | "LOCKED",
  now: Date,
): Promise<ResultRow | null> {
  const existing = await db.query.results.findFirst({ where: eq(results.sessionId, session.id) });
  if (existing) return existing;

  const exam = await db.query.exams.findFirst({ where: eq(exams.id, session.examId) });
  if (!exam) return null;

  const qs = await loadExamQuestions(session.examId);
  const answers = await db.query.studentAnswers.findMany({
    where: eq(studentAnswers.sessionId, session.id),
  });

  const grade = gradeAnswers(
    qs.map((q) => ({
      id: q.id,
      type: q.type,
      score: q.score,
      correctOptionId: q.options.find((o) => o.isCorrect)?.id ?? null,
      correctOptionIds:
        q.type === "PG" && q.multipleCorrect
          ? q.options.filter((o) => o.isCorrect).map((o) => o.id)
          : null,
      multipleCorrect: q.type === "PG" && q.multipleCorrect,
    })),
    answers.map((a) => ({
      questionId: a.questionId,
      optionId: a.optionId,
      optionIds: a.optionIds,
      answerText: a.answerText,
    })),
  );

  const resultStatus = grade.hasEssay ? "PENDING_ESSAY" : "GRADED";
  const [result] = await db
    .insert(results)
    .values({
      sessionId: session.id,
      studentId: session.studentId,
      examId: exam.id,
      courseId: exam.courseId,
      pgScore: grade.pgScore,
      essayScore: 0,
      totalScore: grade.totalScore,
      maxScore: grade.maxScore,
      status: resultStatus,
      gradedAt: resultStatus === "GRADED" ? now : null,
    })
    .onConflictDoNothing({ target: results.sessionId })
    .returning();

  if (!result) {
    return (await db.query.results.findFirst({ where: eq(results.sessionId, session.id) })) ?? null;
  }

  await db
    .update(examSessions)
    .set({ status, submittedAt: now })
    .where(eq(examSessions.id, session.id));

  for (const [qid, g] of Object.entries(grade.perQuestion)) {
    await db
      .update(studentAnswers)
      .set({ isCorrect: g.correct, score: g.score })
      .where(and(eq(studentAnswers.sessionId, session.id), eq(studentAnswers.questionId, qid)));
  }

  return result;
}

async function buildExamPayload(
  sessionId: string,
  studentId: string,
  now: Date,
): Promise<{
  session: ReturnType<typeof serializeSession>;
  exam: { id: string; title: string; courseId: string };
  serverTime: string;
  endsAt: string;
  violations: number;
  questions: ReturnType<typeof serializeQuestionPublic>[];
  answers: { questionId: string; optionId: string | null; optionIds: string[] | null; answerText: string | null }[];
} | null> {
  const session = await db.query.examSessions.findFirst({ where: eq(examSessions.id, sessionId) });
  if (!session || session.studentId !== studentId) return null;

  const exam = await db.query.exams.findFirst({ where: eq(exams.id, session.examId) });
  if (!exam) return null;

  const qs = await loadExamQuestions(session.examId);
  const answers = await db.query.studentAnswers.findMany({
    where: eq(studentAnswers.sessionId, sessionId),
  });

  return {
    session: serializeSession(session),
    exam: { id: exam.id, title: exam.title, courseId: exam.courseId },
    serverTime: now.toISOString(),
    endsAt: session.endsAt.toISOString(),
    violations: session.violations,
    questions: qs.map(serializeQuestionPublic),
    answers: answers.map((a) => ({
      questionId: a.questionId,
      optionId: a.optionId,
      optionIds: a.optionIds ?? null,
      answerText: a.answerText,
    })),
  };
}
