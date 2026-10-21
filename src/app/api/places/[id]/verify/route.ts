import { NextRequest, NextResponse } from "next/server";
import { PlaceRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const action = body.action as "verify" | "reject";
    const reason = body.reason as string | undefined;

    if (!["verify", "reject"].includes(action)) {
      return NextResponse.json(
        { success: false, error: "Aksi tidak valid (verify atau reject)" },
        { status: 400 }
      );
    }

    const updated = PlaceRepository.updateVerification(
      id,
      action === "verify" ? "verified" : "rejected",
      reason
    );

    if (!updated) {
      return NextResponse.json({ success: false, error: "Tempat tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
