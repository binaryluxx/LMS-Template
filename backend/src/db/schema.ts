import { relations, sql } from "drizzle-orm";
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const publishStatusEnum = pgEnum("publish_status", ["DRAFT", "PUBLISHED"]);
export const achievementLevelEnum = pgEnum("achievement_level", [
  "KABUPATEN",
  "PROVINSI",
  "NASIONAL",
  "INTERNASIONAL",
]);
export const attendanceStatusEnum = pgEnum("attendance_status", [
  "HADIR",
  "TERLAMBAT",
  "IZIN",
  "SAKIT",
  "TUGAS_LUAR",
]);
export const questionTypeEnum = pgEnum("question_type", ["PG", "ESSAY"]);
export const examSessionStatusEnum = pgEnum("exam_session_status", [
  "ACTIVE",
  "SUBMITTED",
  "EXPIRED",
  "LOCKED",
]);
export const resultStatusEnum = pgEnum("result_status", ["PENDING_ESSAY", "GRADED"]);
export const scheduleKindEnum = pgEnum("schedule_kind", [
  "PELAJARAN",
  "OUTCLASS",
  "EKSKUL",
  "PENDAMPINGAN",
]);

export const news = pgTable(
  "news",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull(),
    content: text("content").notNull(),
    excerpt: varchar("excerpt", { length: 600 }).notNull(),
    imageUrl: varchar("image_url", { length: 600 }).notNull(),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    category: varchar("category", { length: 80 }).notNull(),
    status: publishStatusEnum("status").notNull().default("DRAFT"),
    metaTitle: varchar("meta_title", { length: 255 }).notNull(),
    metaDesc: varchar("meta_desc", { length: 600 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("news_slug_idx").on(t.slug),
    index("news_status_idx").on(t.status),
    index("news_category_idx").on(t.category),
    index("news_created_at_idx").on(t.createdAt),
  ],
);

export const achievements = pgTable(
  "achievements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull(),
    description: text("description").notNull(),
    studentName: varchar("student_name", { length: 255 }).notNull(),
    level: achievementLevelEnum("level").notNull(),
    date: date("date").notNull(),
    imageUrl: varchar("image_url", { length: 600 }).notNull(),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    status: publishStatusEnum("status").notNull().default("DRAFT"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("achievements_slug_idx").on(t.slug),
    index("achievements_status_idx").on(t.status),
    index("achievements_level_idx").on(t.level),
    index("achievements_date_idx").on(t.date),
  ],
);

export const galleries = pgTable(
  "galleries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull(),
    description: text("description").notNull(),
    eventDate: date("event_date").notNull(),
    imageUrl: varchar("image_url", { length: 600 }).notNull(),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    albumUrl: varchar("album_url", { length: 600 }),
    status: publishStatusEnum("status").notNull().default("DRAFT"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("galleries_slug_idx").on(t.slug),
    index("galleries_status_idx").on(t.status),
    index("galleries_date_idx").on(t.eventDate),
  ],
);

export const admins = pgTable(
  "admins",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: varchar("username", { length: 80 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: varchar("role", { length: 40 }).notNull().default("admin"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("admins_username_idx").on(t.username)],
);

export const newsRelations = relations(news, () => ({}));
export const achievementsRelations = relations(achievements, () => ({}));
export const galleriesRelations = relations(galleries, () => ({}));
export const adminsRelations = relations(admins, () => ({}));

export const teachers = pgTable(
  "teachers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 255 }).notNull(),
    nip: varchar("nip", { length: 80 }).notNull(),
    username: varchar("username", { length: 80 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    passwordPlain: varchar("password_plain", { length: 128 }),
    mapelUtama: varchar("mapel_utama", { length: 120 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("teachers_username_idx").on(t.username)],
);

export const attendance = pgTable(
  "attendance",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => teachers.id, { onDelete: "cascade" }),
    mapel: varchar("mapel", { length: 120 }).notNull(),
    kelas: varchar("kelas", { length: 80 }).notNull(),
    session: varchar("session", { length: 80 }).notNull(),
    status: attendanceStatusEnum("status").notNull(),
    materi: text("materi").notNull(),
    photoUrl: varchar("photo_url", { length: 600 }).notNull(),
    geoLat: doublePrecision("geo_lat").notNull(),
    geoLng: doublePrecision("geo_lng").notNull(),
    geoAccuracy: doublePrecision("geo_accuracy").notNull(),
    geoCapturedAt: timestamp("geo_captured_at", { withTimezone: true }).notNull(),
    serverTime: timestamp("server_time", { withTimezone: true }).notNull().defaultNow(),
    verified: boolean("verified").notNull().default(false),
  },
  (t) => [
    index("attendance_teacher_idx").on(t.teacherId),
    index("attendance_server_time_idx").on(t.serverTime),
    index("attendance_status_idx").on(t.status),
  ],
);

export const teachersRelations = relations(teachers, ({ many }) => ({
  attendance: many(attendance),
  courses: many(courses),
  schedule: many(schedule),
  homeroomClasses: many(classes),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  teacher: one(teachers, { fields: [attendance.teacherId], references: [teachers.id] }),
}));

/* --------------------- Inti Sekolah (kelas, mapel, jadwal) --------------------- */

export const subjects = pgTable(
  "subjects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 120 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("subjects_name_idx").on(t.name)],
);

export const classes = pgTable(
  "classes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 80 }).notNull(),
    grade: integer("grade").notNull(),
    homeroomTeacherId: uuid("homeroom_teacher_id").references(() => teachers.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("classes_name_idx").on(t.name)],
);

export const schedule = pgTable(
  "schedule",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => teachers.id, { onDelete: "cascade" }),
    classId: uuid("class_id").references(() => classes.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    kind: scheduleKindEnum("kind").notNull().default("PELAJARAN"),
    label: varchar("label", { length: 120 }).notNull().default(""),
    day: varchar("day", { length: 10 }),
    jamKe: integer("jam_ke"),
    startTime: varchar("start_time", { length: 8 }),
    endTime: varchar("end_time", { length: 8 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("schedule_teacher_idx").on(t.teacherId),
    index("schedule_class_idx").on(t.classId),
  ],
);

export const subjectsRelations = relations(subjects, ({ many }) => ({
  schedule: many(schedule),
}));

export const classesRelations = relations(classes, ({ one, many }) => ({
  homeroomTeacher: one(teachers, {
    fields: [classes.homeroomTeacherId],
    references: [teachers.id],
  }),
  schedule: many(schedule),
}));

export const scheduleRelations = relations(schedule, ({ one }) => ({
  teacher: one(teachers, { fields: [schedule.teacherId], references: [teachers.id] }),
  class: one(classes, { fields: [schedule.classId], references: [classes.id] }),
  subject: one(subjects, { fields: [schedule.subjectId], references: [subjects.id] }),
}));

export type SubjectRow = typeof subjects.$inferSelect;
export type SubjectInsert = typeof subjects.$inferInsert;
export type ClassRow = typeof classes.$inferSelect;
export type ClassInsert = typeof classes.$inferInsert;
export type ScheduleRow = typeof schedule.$inferSelect;
export type ScheduleInsert = typeof schedule.$inferInsert;

/* ------------------------------ Ujian (LMS) ------------------------------ */

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 255 }).notNull(),
    username: varchar("username", { length: 80 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    passwordPlain: varchar("password_plain", { length: 128 }),
    kelas: varchar("kelas", { length: 80 }).notNull(),
    nis: varchar("nis", { length: 20 }),
    nisn: varchar("nisn", { length: 20 }),
    role: varchar("role", { length: 20 }).notNull().default("siswa"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_username_idx").on(t.username), index("users_kelas_idx").on(t.kelas)],
);

export const courses = pgTable(
  "courses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 120 }).notNull(),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => teachers.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    thumbnailUrl: varchar("thumbnail_url", { length: 600 }).notNull(),
    status: publishStatusEnum("status").notNull().default("DRAFT"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("courses_teacher_idx").on(t.teacherId),
    index("courses_status_idx").on(t.status),
  ],
);

export const exams = pgTable(
  "exams",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    durationMinutes: integer("duration_minutes").notNull(),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    weight: integer("weight").notNull().default(100),
    status: publishStatusEnum("status").notNull().default("DRAFT"),
    accessPassword: varchar("access_password", { length: 64 }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => teachers.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("exams_course_idx").on(t.courseId),
    index("exams_status_idx").on(t.status),
  ],
);

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    type: questionTypeEnum("type").notNull().default("PG"),
    text: text("text").notNull(),
    imageUrl: varchar("image_url", { length: 600 }),
    multipleCorrect: boolean("multiple_correct").notNull().default(false),
    score: doublePrecision("score").notNull().default(1),
    order: integer("order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("questions_exam_idx").on(t.examId)],
);

export const options = pgTable(
  "options",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    text: varchar("text", { length: 600 }).notNull(),
    imageUrl: varchar("image_url", { length: 600 }),
    isCorrect: boolean("is_correct").notNull().default(false),
    order: integer("order").notNull().default(0),
  },
  (t) => [index("options_question_idx").on(t.questionId)],
);

export const examSessions = pgTable(
  "exam_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    deviceId: varchar("device_id", { length: 120 }).notNull(),
    status: examSessionStatusEnum("status").notNull().default("ACTIVE"),
    /* Anti-cheat server-side: jumlah pelanggaran & denyut terakhir. Client bisa
       di-refresh/dimatikan, jadi hitungan wajib hidup di server. */
    violations: integer("violations").notNull().default(0),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("exam_sessions_active_idx")
      .on(t.studentId, t.examId)
      .where(sql`${t.status} = 'ACTIVE'`),
    index("exam_sessions_student_idx").on(t.studentId),
    index("exam_sessions_exam_idx").on(t.examId),
  ],
);

export const studentAnswers = pgTable(
  "student_answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => examSessions.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    optionId: uuid("option_id")
      .references(() => options.id, { onDelete: "set null" }),
    optionIds: jsonb("option_ids").$type<string[]>(),
    answerText: text("answer_text"),
    isCorrect: boolean("is_correct"),
    score: doublePrecision("score"),
    answeredAt: timestamp("answered_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("student_answers_session_question_idx").on(t.sessionId, t.questionId),
  ],
);

export const results = pgTable(
  "results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => examSessions.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    pgScore: doublePrecision("pg_score").notNull().default(0),
    essayScore: doublePrecision("essay_score").notNull().default(0),
    totalScore: doublePrecision("total_score").notNull().default(0),
    maxScore: doublePrecision("max_score").notNull().default(0),
    status: resultStatusEnum("status").notNull().default("PENDING_ESSAY"),
    gradedAt: timestamp("graded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("results_session_idx").on(t.sessionId),
    index("results_student_idx").on(t.studentId),
    index("results_exam_idx").on(t.examId),
    index("results_course_idx").on(t.courseId),
  ],
);

export type TeacherRow = typeof teachers.$inferSelect;
export type TeacherInsert = typeof teachers.$inferInsert;
export type AttendanceRow = typeof attendance.$inferSelect;
export type AttendanceInsert = typeof attendance.$inferInsert;

export type NewsRow = typeof news.$inferSelect;
export type NewsInsert = typeof news.$inferInsert;
export type AchievementRow = typeof achievements.$inferSelect;
export type AchievementInsert = typeof achievements.$inferInsert;
export type GalleryRow = typeof galleries.$inferSelect;
export type GalleryInsert = typeof galleries.$inferInsert;
export type AdminRow = typeof admins.$inferSelect;
export type AdminInsert = typeof admins.$inferInsert;

export const usersRelations = relations(users, ({ many }) => ({
  examSessions: many(examSessions),
  results: many(results),
}));

export const coursesRelations = relations(courses, ({ one, many }) => ({
  teacher: one(teachers, { fields: [courses.teacherId], references: [teachers.id] }),
  exams: many(exams),
  results: many(results),
}));

export const examsRelations = relations(exams, ({ one, many }) => ({
  course: one(courses, { fields: [exams.courseId], references: [courses.id] }),
  teacher: one(teachers, { fields: [exams.createdBy], references: [teachers.id] }),
  questions: many(questions),
  sessions: many(examSessions),
  results: many(results),
}));

export const questionsRelations = relations(questions, ({ one, many }) => ({
  exam: one(exams, { fields: [questions.examId], references: [exams.id] }),
  options: many(options),
  answers: many(studentAnswers),
}));

export const optionsRelations = relations(options, ({ one, many }) => ({
  question: one(questions, { fields: [options.questionId], references: [questions.id] }),
  answers: many(studentAnswers),
}));

export const examSessionsRelations = relations(examSessions, ({ one, many }) => ({
  student: one(users, { fields: [examSessions.studentId], references: [users.id] }),
  exam: one(exams, { fields: [examSessions.examId], references: [exams.id] }),
  answers: many(studentAnswers),
  result: one(results, { fields: [examSessions.id], references: [results.sessionId] }),
}));

export const studentAnswersRelations = relations(studentAnswers, ({ one }) => ({
  session: one(examSessions, { fields: [studentAnswers.sessionId], references: [examSessions.id] }),
  question: one(questions, { fields: [studentAnswers.questionId], references: [questions.id] }),
  option: one(options, { fields: [studentAnswers.optionId], references: [options.id] }),
}));

export const resultsRelations = relations(results, ({ one }) => ({
  session: one(examSessions, { fields: [results.sessionId], references: [examSessions.id] }),
  student: one(users, { fields: [results.studentId], references: [users.id] }),
  exam: one(exams, { fields: [results.examId], references: [exams.id] }),
  course: one(courses, { fields: [results.courseId], references: [courses.id] }),
}));

export interface ProgramItem {
  title: string;
  desc: string;
  image: string;
  icon: string;
  wide: boolean;
}

export interface TestimonialItem {
  quote: string;
  name: string;
  role: string;
}

export const siteSettings = pgTable("site_settings", {
  id: integer("id").primaryKey(),
  schoolName: varchar("school_name", { length: 160 }).notNull(),
  shortName: varchar("short_name", { length: 80 }).notNull(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  tagline: varchar("tagline", { length: 120 }).notNull(),
  description: text("description").notNull(),
  profileText: text("profile_text").notNull(),
  officeHours: text("office_hours").notNull(),
  address: varchar("address", { length: 400 }).notNull(),
  email: varchar("email", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 40 }).notNull(),
  whatsapp: varchar("whatsapp", { length: 40 }).notNull(),
  instagram: varchar("instagram", { length: 200 }).notNull(),
  facebook: varchar("facebook", { length: 200 }).notNull(),
  youtube: varchar("youtube", { length: 200 }).notNull(),
  siswa: integer("siswa").notNull(),
  pendidik: integer("pendidik").notNull(),
  tahunBerdiri: integer("tahun_berdiri").notNull(),
  prestasi: integer("prestasi").notNull(),
  programTitle: varchar("program_title", { length: 160 }).notNull(),
  programSubtitle: text("program_subtitle").notNull(),
  programs: jsonb("programs").$type<ProgramItem[]>().notNull(),
  testimonial: jsonb("testimonial").$type<TestimonialItem>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SiteSettingsRow = typeof siteSettings.$inferSelect;
export type UserRow = typeof users.$inferSelect;
export type UserInsert = typeof users.$inferInsert;
export type CourseRow = typeof courses.$inferSelect;
export type CourseInsert = typeof courses.$inferInsert;
export type ExamRow = typeof exams.$inferSelect;
export type ExamInsert = typeof exams.$inferInsert;
export type QuestionRow = typeof questions.$inferSelect;
export type QuestionInsert = typeof questions.$inferInsert;
export type OptionRow = typeof options.$inferSelect;
export type OptionInsert = typeof options.$inferInsert;
export type ExamSessionRow = typeof examSessions.$inferSelect;
export type ExamSessionInsert = typeof examSessions.$inferInsert;
export type StudentAnswerRow = typeof studentAnswers.$inferSelect;
export type StudentAnswerInsert = typeof studentAnswers.$inferInsert;
export type ResultRow = typeof results.$inferSelect;
export type ResultInsert = typeof results.$inferInsert;