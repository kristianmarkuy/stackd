BEGIN;

CREATE SCHEMA IF NOT EXISTS "stackd";
SET LOCAL search_path TO "stackd";

-- CreateEnum
CREATE TYPE "AccountRole" AS ENUM ('organizer', 'queue_master');

-- CreateTable
CREATE TABLE "club_state" (
    "id" INTEGER NOT NULL,
    "revision" BIGINT NOT NULL,
    "current" TEXT NOT NULL,
    "undo" TEXT,

    CHECK ("id" = 1),
    CONSTRAINT "club_state_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "AccountRole" NOT NULL,
    "salt" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "logins" (
    "token_hash" TEXT NOT NULL,
    "account_id" INTEGER NOT NULL,
    "expires" BIGINT NOT NULL,

    CONSTRAINT "logins_pkey" PRIMARY KEY ("token_hash")
);

-- CreateTable
CREATE TABLE "matches" (
    "revision" BIGINT NOT NULL,
    "session_id" TEXT NOT NULL,
    "court" INTEGER NOT NULL,
    "started" BIGINT NOT NULL,
    "finished" BIGINT NOT NULL,
    "winner" INTEGER NOT NULL,
    "score_a" INTEGER,
    "score_b" INTEGER,
    "players" TEXT NOT NULL,
    "recorded_by" INTEGER NOT NULL,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("revision")
);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_username_key" ON "accounts"("username");

-- CreateIndex
CREATE INDEX "matches_by_session" ON "matches"("session_id", "revision" DESC);

-- AddForeignKey
ALTER TABLE "logins" ADD CONSTRAINT "logins_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_recorded_by_fkey" FOREIGN KEY ("recorded_by") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT;
