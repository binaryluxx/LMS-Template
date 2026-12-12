CREATE TYPE "public"."schedule_kind" AS ENUM('PELAJARAN', 'OUTCLASS', 'EKSKUL', 'PENDAMPINGAN');--> statement-breakpoint
CREATE TABLE "classes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"grade" integer NOT NULL,
	"homeroom_teacher_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schedule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"class_id" uuid,
	"subject_id" uuid,
	"kind" "schedule_kind" DEFAULT 'PELAJARAN' NOT NULL,
	"label" varchar(120) DEFAULT '' NOT NULL,
	"day" varchar(10),
	"jam_ke" integer,
	"start_time" varchar(8),
	"end_time" varchar(8),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "teachers" ADD COLUMN "password_plain" varchar(128);--> statement-breakpoint
ALTER TABLE "teachers" ADD COLUMN "mapel_utama" varchar(120);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "password_plain" varchar(128);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "nis" varchar(20);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "nisn" varchar(20);--> statement-breakpoint
ALTER TABLE "classes" ADD CONSTRAINT "classes_homeroom_teacher_id_teachers_id_fk" FOREIGN KEY ("homeroom_teacher_id") REFERENCES "public"."teachers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule" ADD CONSTRAINT "schedule_teacher_id_teachers_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule" ADD CONSTRAINT "schedule_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule" ADD CONSTRAINT "schedule_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "classes_name_idx" ON "classes" USING btree ("name");--> statement-breakpoint
CREATE INDEX "schedule_teacher_idx" ON "schedule" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "schedule_class_idx" ON "schedule" USING btree ("class_id");--> statement-breakpoint
CREATE UNIQUE INDEX "subjects_name_idx" ON "subjects" USING btree ("name");--> statement-breakpoint
CREATE INDEX "users_kelas_idx" ON "users" USING btree ("kelas");