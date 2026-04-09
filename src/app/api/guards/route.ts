import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// Get all guards
export async function GET(req: Request) {
  try {
    const guards = await prisma.user.findMany({
      where: { role: "guard" },
      orderBy: { created_at: "desc" },
    });
    return NextResponse.json(guards);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Update guard status (approve/reject) and KP Range
export async function PATCH(req: Request) {
  try {
    const { id, status, kp_start, kp_end } = await req.json();

    if (!id) {
      return NextResponse.json({ error: "Missing guard id" }, { status: 400 });
    }

    const dataToUpdate: any = {};
    if (status !== undefined) dataToUpdate.status = status;
    if (kp_start !== undefined) dataToUpdate.kp_start = parseFloat(kp_start);
    if (kp_end !== undefined) dataToUpdate.kp_end = parseFloat(kp_end);

    const updatedUser = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
    });

    return NextResponse.json(updatedUser);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Add new guard
export async function POST(req: Request) {
  try {
    const { name, mobile_number, kp_start, kp_end } = await req.json();

    if (!name || !mobile_number) {
      return NextResponse.json({ error: "Name and Mobile number are required" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { mobile_number } });
    if (existing) {
      return NextResponse.json({ error: "Mobile number already registered" }, { status: 400 });
    }

    const newUser = await prisma.user.create({
      data: {
        name,
        mobile_number,
        role: "guard",
        status: "approved",
        kp_start: kp_start !== undefined ? parseFloat(kp_start) : null,
        kp_end: kp_end !== undefined ? parseFloat(kp_end) : null,
      },
    });

    return NextResponse.json(newUser, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Delete guard and related assignments
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    await prisma.$transaction(async (tx) => {
      await tx.assignment.deleteMany({ where: { guard_id: id } });
      await tx.user.delete({ where: { id } });
    });

    return NextResponse.json({ message: "Guard deleted" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
