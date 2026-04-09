import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const guard_id = searchParams.get("guard_id");

    const where = guard_id ? { guard_id } : {};

    const assignments = await prisma.assignment.findMany({
      where,
      include: {
        location: true,
        guard: { select: { name: true, mobile_number: true } },
      },
      orderBy: { assigned_date: "desc" },
    });

    return NextResponse.json(assignments);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { location_id, guard_id } = await req.json();

    if (!location_id || !guard_id) {
      return NextResponse.json({ error: "location_id and guard_id are required" }, { status: 400 });
    }

    // Check if assignment already exists
    const existing = await prisma.assignment.findFirst({
      where: { location_id, guard_id },
    });

    if (existing) {
      return NextResponse.json({ error: "Assignment already exists" }, { status: 400 });
    }

    const assignment = await prisma.assignment.create({
      data: { location_id, guard_id, status: "pending" },
    });

    return NextResponse.json(assignment, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
