import { NextResponse } from "next/server";
import { PlaceRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function POST() {
  try {
    PlaceRepository.seedInitialPlaces();
    return NextResponse.json({
      success: true,
      message: "Database SQL berhasil diinisialisasi ulang dengan data awal",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
