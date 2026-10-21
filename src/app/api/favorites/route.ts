import { NextRequest, NextResponse } from "next/server";
import { FavoriteRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId") || "default_user";
    const favorites = FavoriteRepository.getFavorites(userId);

    return NextResponse.json({ success: true, count: favorites.length, data: favorites });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const placeId = body.placeId as string;
    const userId = (body.userId as string) || "default_user";

    if (!placeId) {
      return NextResponse.json(
        { success: false, error: "placeId wajib diisi" },
        { status: 400 }
      );
    }

    const result = FavoriteRepository.toggleFavorite(placeId, userId);
    return NextResponse.json({ success: true, data: result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
