CREATE TYPE "public"."attendance_status" AS ENUM('HADIR', 'TERLAMBAT', 'IZIN', 'SAKIT', 'TUGAS_LUAR');--> statement-breakpoint
CREATE TABLE "attendance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"mapel" varchar(120) NOT NULL,
	"kelas" varchar(80) NOT NULL,
	"session" varchar(80) NOT NULL,
	"status" "attendance_status" NOT NULL,
	"materi" text NOT NULL,
	"photo_url" varchar(600) NOT NULL,
	"geo_lat" double precision NOT NULL,
	"geo_lng" double precision NOT NULL,
	"geo_accuracy" double precision NOT NULL,
	"geo_captured_at" timestamp with time zone NOT NULL,
	"server_time" timestamp with time zone DEFAULT now() NOT NULL,
	"verified" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "teachers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"nip" varchar(80) NOT NULL,
	"username" varchar(80) NOT NULL,
	"password_hash" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_teacher_id_teachers_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attendance_teacher_idx" ON "attendance" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "attendance_server_time_idx" ON "attendance" USING btree ("server_time");--> statement-breakpoint
CREATE INDEX "attendance_status_idx" ON "attendance" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "teachers_username_idx" ON "teachers" USING btree ("username");