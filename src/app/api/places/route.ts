import { NextRequest, NextResponse } from "next/server";
import { PlaceRepository } from "@/server/db/repository";
import type { Category, VerificationStatus } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = (searchParams.get("category") as Category) || undefined;
    const verification = (searchParams.get("verification") as VerificationStatus) || undefined;
    const search = searchParams.get("search") || undefined;
    const all = searchParams.get("all") === "true";

    // If 'all' is true, return all verification statuses (for admin); otherwise default to verified or requested status
    const filterVerification = all ? undefined : verification;

    const places = PlaceRepository.getAllPlaces({
      category,
      verification: filterVerification,
      search,
    });

    return NextResponse.json({ success: true, count: places.length, data: places });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.name || !body.category || !body.coords) {
      return NextResponse.json(
        { success: false, error: "Data tempat tidak lengkap (nama, kategori, koordinat wajib diisi)" },
        { status: 400 }
      );
    }

    const newPlace = PlaceRepository.createPlace({
      id: body.id || `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: body.name,
      category: body.category,
      description: body.description || "",
      address: body.address || "",
      area: body.area || "Jakarta Selatan",
      coords: body.coords,
      priceMin: body.priceMin ?? 0,
      priceMax: body.priceMax ?? 0,
      atmospheres: body.atmospheres || [],
      facilities: body.facilities || [],
      activities: body.activities || [],
      crowdLevel: body.crowdLevel || "low",
      openHours: body.openHours || { open: "08:00", close: "22:00" },
      images: body.images || [],
      videoUrl: body.videoUrl,
      menu: body.menu || [],
      ownerName: body.ownerName,
    });

    return NextResponse.json({ success: true, data: newPlace }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
