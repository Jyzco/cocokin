import { NextResponse } from "next/server";
import { DatabaseSync } from "node:sqlite";

export const runtime = "nodejs";

export async function GET() {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE health (status TEXT); INSERT INTO health VALUES ('ok');");
  const row = db.prepare("SELECT status FROM health").get() as { status: string };
  db.close();

  return NextResponse.json({ success: true, dbStatus: row.status });
}
