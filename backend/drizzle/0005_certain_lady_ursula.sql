ALTER TABLE "questions" ADD COLUMN "image_url" varchar(600);--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "multiple_correct" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "student_answers" ADD COLUMN "option_ids" jsonb;