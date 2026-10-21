import { NextRequest, NextResponse } from "next/server";
import { PlanRepository } from "@/server/db/repository";

export const runtime = "nodejs";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();

    const ok = PlanRepository.updatePlan(id, {
      date: body.date,
      time: body.time,
      notes: body.notes,
    });

    if (!ok) {
      return NextResponse.json({ success: false, error: "Gagal memperbarui rencana kunjungan" }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: "Rencana berhasil diperbarui" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    PlanRepository.deletePlan(id);
    return NextResponse.json({ success: true, message: "Rencana berhasil dihapus" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
