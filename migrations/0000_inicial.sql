CREATE TABLE "competition" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	CONSTRAINT "competition_kind" CHECK ("competition"."kind" IN ('league','cup'))
);
--> statement-breakpoint
CREATE TABLE "import_run" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "import_run_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"source_id" text NOT NULL,
	"revision" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"status" text DEFAULT 'running' NOT NULL,
	"counts" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"error" text,
	CONSTRAINT "import_run_status" CHECK ("import_run"."status" IN ('running','ok','failed'))
);
--> statement-breakpoint
CREATE TABLE "lineup_entry" (
	"match_id" bigint NOT NULL,
	"team_id" text NOT NULL,
	"seq" smallint NOT NULL,
	"printed_name" text NOT NULL,
	"person_id" text,
	"starter" boolean NOT NULL,
	"line" smallint,
	"captain" boolean DEFAULT false NOT NULL,
	"on_minute" smallint,
	"off_minute" smallint,
	CONSTRAINT "lineup_entry_match_id_team_id_seq_pk" PRIMARY KEY("match_id","team_id","seq")
);
--> statement-breakpoint
CREATE TABLE "match" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "match_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"competition_id" text NOT NULL,
	"season_id" smallint NOT NULL,
	"phase" text NOT NULL,
	"matchday" smallint,
	"played_on" date,
	"local_time" time,
	"kickoff" timestamp with time zone,
	"home_id" text NOT NULL,
	"away_id" text NOT NULL,
	"venue_id" text,
	"neutral" boolean DEFAULT false NOT NULL,
	"status" text NOT NULL,
	"home_goals" smallint,
	"away_goals" smallint,
	"home_goals_90" smallint,
	"away_goals_90" smallint,
	"home_goals_ht" smallint,
	"away_goals_ht" smallint,
	"home_pens" smallint,
	"away_pens" smallint,
	"extra_time" boolean DEFAULT false NOT NULL,
	"attendance" integer,
	"calendar_sequence" integer DEFAULT 0 NOT NULL,
	"source_id" text NOT NULL,
	"source_ref" text NOT NULL,
	"import_run_id" bigint NOT NULL,
	CONSTRAINT "match_slug_unique" UNIQUE("slug"),
	CONSTRAINT "match_identity" UNIQUE("competition_id","season_id","phase","home_id","away_id"),
	CONSTRAINT "match_teams_differ" CHECK ("match"."home_id" <> "match"."away_id"),
	CONSTRAINT "match_status" CHECK ("match"."status" IN ('scheduled','played','awarded','postponed')),
	CONSTRAINT "match_attendance_positive" CHECK ("match"."attendance" > 0),
	CONSTRAINT "match_score_when_finished" CHECK (("match"."status" IN ('played','awarded')) = ("match"."home_goals" IS NOT NULL AND "match"."away_goals" IS NOT NULL)),
	CONSTRAINT "match_pens_paired" CHECK (("match"."home_pens" IS NULL) = ("match"."away_pens" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "match_correction" (
	"match_id" bigint NOT NULL,
	"field" text NOT NULL,
	"source_url" text NOT NULL,
	"recorded_on" date NOT NULL,
	"note" text,
	CONSTRAINT "match_correction_match_id_field_pk" PRIMARY KEY("match_id","field")
);
--> statement-breakpoint
CREATE TABLE "match_event" (
	"match_id" bigint NOT NULL,
	"seq" smallint NOT NULL,
	"team_id" text NOT NULL,
	"kind" text NOT NULL,
	"minute" smallint NOT NULL,
	"added" smallint,
	"printed_name" text NOT NULL,
	"person_id" text,
	CONSTRAINT "match_event_match_id_seq_pk" PRIMARY KEY("match_id","seq"),
	CONSTRAINT "match_event_kind" CHECK ("match_event"."kind" IN ('goal','penalty','own_goal','yellow','second_yellow','red'))
);
--> statement-breakpoint
CREATE TABLE "match_official" (
	"match_id" bigint NOT NULL,
	"seq" smallint NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "match_official_match_id_seq_pk" PRIMARY KEY("match_id","seq")
);
--> statement-breakpoint
CREATE TABLE "person" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"wikidata_id" text,
	CONSTRAINT "person_wikidata_id_unique" UNIQUE("wikidata_id")
);
--> statement-breakpoint
CREATE TABLE "person_alias" (
	"source_id" text NOT NULL,
	"alias" text NOT NULL,
	"person_id" text NOT NULL,
	CONSTRAINT "person_alias_source_id_alias_pk" PRIMARY KEY("source_id","alias")
);
--> statement-breakpoint
CREATE TABLE "season" (
	"id" smallint PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "season_label_unique" UNIQUE("label")
);
--> statement-breakpoint
CREATE TABLE "source" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"licence" text NOT NULL,
	"url" text NOT NULL,
	"credit" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "standing" (
	"competition_id" text NOT NULL,
	"season_id" smallint NOT NULL,
	"team_id" text NOT NULL,
	"position" smallint NOT NULL,
	"played" smallint NOT NULL,
	"won" smallint NOT NULL,
	"drawn" smallint NOT NULL,
	"lost" smallint NOT NULL,
	"goals_for" smallint NOT NULL,
	"goals_against" smallint NOT NULL,
	"points" smallint NOT NULL,
	"complete" boolean NOT NULL,
	CONSTRAINT "standing_competition_id_season_id_team_id_pk" PRIMARY KEY("competition_id","season_id","team_id"),
	CONSTRAINT "standing_position" UNIQUE("competition_id","season_id","position")
);
--> statement-breakpoint
CREATE TABLE "team" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"country" char(3) NOT NULL,
	"colour_1" text,
	"colour_2" text
);
--> statement-breakpoint
CREATE TABLE "team_alias" (
	"source_id" text NOT NULL,
	"alias" text NOT NULL,
	"team_id" text NOT NULL,
	CONSTRAINT "team_alias_source_id_alias_pk" PRIMARY KEY("source_id","alias")
);
--> statement-breakpoint
CREATE TABLE "trophy" (
	"id" text PRIMARY KEY NOT NULL,
	"competition_id" text NOT NULL,
	"season_id" smallint NOT NULL,
	"year" smallint NOT NULL,
	"title" text NOT NULL,
	"deciding_match_id" bigint,
	"summary" text NOT NULL,
	"facts" jsonb NOT NULL,
	"source_url" text NOT NULL,
	CONSTRAINT "trophy_year_unique" UNIQUE("year")
);
--> statement-breakpoint
CREATE TABLE "venue" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "import_run" ADD CONSTRAINT "import_run_source_id_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."source"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lineup_entry" ADD CONSTRAINT "lineup_entry_match_id_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."match"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lineup_entry" ADD CONSTRAINT "lineup_entry_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lineup_entry" ADD CONSTRAINT "lineup_entry_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match" ADD CONSTRAINT "match_competition_id_competition_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competition"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match" ADD CONSTRAINT "match_season_id_season_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."season"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match" ADD CONSTRAINT "match_home_id_team_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."team"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match" ADD CONSTRAINT "match_away_id_team_id_fk" FOREIGN KEY ("away_id") REFERENCES "public"."team"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match" ADD CONSTRAINT "match_venue_id_venue_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."venue"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match" ADD CONSTRAINT "match_source_id_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."source"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match" ADD CONSTRAINT "match_import_run_id_import_run_id_fk" FOREIGN KEY ("import_run_id") REFERENCES "public"."import_run"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_correction" ADD CONSTRAINT "match_correction_match_id_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."match"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_event" ADD CONSTRAINT "match_event_match_id_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."match"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_event" ADD CONSTRAINT "match_event_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_event" ADD CONSTRAINT "match_event_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_official" ADD CONSTRAINT "match_official_match_id_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."match"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_alias" ADD CONSTRAINT "person_alias_source_id_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."source"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_alias" ADD CONSTRAINT "person_alias_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "standing" ADD CONSTRAINT "standing_competition_id_competition_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competition"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "standing" ADD CONSTRAINT "standing_season_id_season_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."season"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "standing" ADD CONSTRAINT "standing_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_alias" ADD CONSTRAINT "team_alias_source_id_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."source"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_alias" ADD CONSTRAINT "team_alias_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trophy" ADD CONSTRAINT "trophy_competition_id_competition_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competition"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trophy" ADD CONSTRAINT "trophy_season_id_season_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."season"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trophy" ADD CONSTRAINT "trophy_deciding_match_id_match_id_fk" FOREIGN KEY ("deciding_match_id") REFERENCES "public"."match"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lineup_person" ON "lineup_entry" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "match_home" ON "match" USING btree ("home_id","played_on" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "match_away" ON "match" USING btree ("away_id","played_on" DESC NULLS FIRST);--> statement-breakpoint
CREATE VIEW "public"."betis_match" AS (
  SELECT
    m.id, m.slug, m.competition_id, m.season_id, m.phase, m.matchday, m.played_on, m.local_time,
    m.kickoff, m.home_id, m.away_id, m.venue_id, m.neutral, m.status, m.home_goals, m.away_goals,
    m.home_pens, m.away_pens, m.extra_time, m.attendance,
    m.home_id = 'betis' AS at_home,
    CASE WHEN m.home_id = 'betis' THEN m.away_id ELSE m.home_id END AS rival_id,
    CASE WHEN m.home_id = 'betis' THEN m.home_goals ELSE m.away_goals END AS goals_for,
    CASE WHEN m.home_id = 'betis' THEN m.away_goals ELSE m.home_goals END AS goals_against,
    CASE
      WHEN m.home_goals IS NULL THEN NULL
      WHEN m.home_goals = m.away_goals THEN 'draw'
      WHEN (m.home_goals > m.away_goals) = (m.home_id = 'betis') THEN 'win'
      ELSE 'loss'
    END AS result,
    CASE WHEN m.home_pens IS NULL THEN NULL
      ELSE (m.home_pens > m.away_pens) = (m.home_id = 'betis') END AS won_shootout
  FROM "match" m
  WHERE 'betis' IN (m.home_id, m.away_id)
);