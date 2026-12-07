import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SCHEMA_SQL } from "./schema";

let dbInstance: DatabaseSync | null = null;
let activeDbPath: string | null = null;

function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
}

function resolveDbPath(): string {
  if (process.env.COCOKIN_DB_PATH) {
    return process.env.COCOKIN_DB_PATH;
  }
  if (isVercelRuntime()) {
    return path.join(os.tmpdir(), "cocokin.db");
  }
  return path.join(process.cwd(), "data", "cocokin.db");
}

export function getDbRuntimeInfo(): { dbPath: string; mode: "vercel-ephemeral" | "local-sqlite" } {
  return {
    dbPath: activeDbPath ?? resolveDbPath(),
    mode: isVercelRuntime() ? "vercel-ephemeral" : "local-sqlite",
  };
}

export function getDatabase(): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = resolveDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  try {
    db.exec("PRAGMA journal_mode = WAL;");
  } catch {
    // Ephemeral or constrained filesystems may not support WAL; fall back to default journal mode.
  }

  db.exec(SCHEMA_SQL);

  activeDbPath = dbPath;
  dbInstance = db;
  return db;
}
