import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const locations = await prisma.location.findMany({
      orderBy: { created_at: "desc" },
      include: {
        assignments: {
          include: { guard: true },
        },
      },
    });

    const activeGuards = await prisma.user.findMany({
      where: {
        role: "guard",
        live_lat: { not: null },
        live_lng: { not: null },
      },
      select: {
        id: true,
        name: true,
        mobile_number: true,
        live_lat: true,
        live_lng: true,
        last_active_at: true,
      },
    });

    return NextResponse.json({ locations, activeGuards }, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
