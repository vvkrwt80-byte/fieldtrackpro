import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { name, mobile_number } = await req.json();

    if (!mobile_number) {
      return NextResponse.json({ error: "Mobile number is required" }, { status: 400 });
    }

    let user = await prisma.user.findUnique({
      where: { mobile_number },
      select: { id: true, name: true, mobile_number: true, role: true, status: true },
    });

    if (!user) {
      if (!name) {
        return NextResponse.json({ error: "Name is required for registration" }, { status: 400 });
      }

      user = await prisma.user.create({
        data: {
          name,
          mobile_number,
          role: "guard",
          status: "pending",
        },
        select: { id: true, name: true, mobile_number: true, role: true, status: true },
      });
      return NextResponse.json({ message: "Registered successfully, pending approval", user }, { status: 201 });
    }

    if (user.status === "pending") {
      return NextResponse.json({ error: "Account is pending admin approval" }, { status: 403 });
    }

    if (user.status === "rejected") {
      return NextResponse.json({ error: "Account rejected" }, { status: 403 });
    }

    return NextResponse.json({ message: "Login successful", user });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
