import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { guard_id, latitude, longitude } = await req.json();

    if (!guard_id || latitude === undefined || longitude === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: guard_id },
      data: {
        live_lat: latitude,
        live_lng: longitude,
        last_active_at: new Date(),
      },
    });

    return NextResponse.json({ success: true, user: updated }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
