import { NextRequest, NextResponse } from "next/server";
import { PlaceRepository } from "@/server/db/repository";
import type { MenuItem } from "@/lib/types";

export const runtime = "nodejs";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const menu = body.menu as MenuItem[];

    if (!Array.isArray(menu)) {
      return NextResponse.json(
        { success: false, error: "Format menu harus berupa array" },
        { status: 400 }
      );
    }

    const updated = PlaceRepository.updateMenu(id, menu);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Tempat tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
