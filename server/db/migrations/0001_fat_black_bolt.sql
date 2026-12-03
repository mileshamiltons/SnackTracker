ALTER TABLE "ratings" DROP CONSTRAINT "ratings_stars_range";--> statement-breakpoint
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_stars_range" CHECK ("ratings"."stars" between 1 and 10);