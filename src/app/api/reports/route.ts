import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import fs from "fs";

export async function GET(req: Request) {
  try {
    const reports = await prisma.patrolReport.findMany({
      include: {
        location: true,
        guard: { select: { name: true, mobile_number: true } },
        images: true,
      },
      orderBy: { submitted_at: "desc" },
    });

    return NextResponse.json(reports);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const location_id = formData.get("location_id") as string;
    const guard_id = formData.get("guard_id") as string;
    const comment = formData.get("comment") as string;
    const actual_lat = parseFloat(formData.get("actual_lat") as string);
    const actual_lng = parseFloat(formData.get("actual_lng") as string);
    const distance_from_target = parseFloat(formData.get("distance_from_target") as string);
    const images = formData.getAll("images") as File[];

    if (!location_id || !guard_id || isNaN(actual_lat) || isNaN(actual_lng)) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Create report
    const report = await prisma.patrolReport.create({
      data: {
        location_id,
        guard_id,
        comment,
        actual_lat,
        actual_lng,
        distance_from_target,
        sync_status: "synced",
      },
    });

    // Mark assignment as completed
    await prisma.assignment.updateMany({
      where: { location_id, guard_id },
      data: { status: "completed" },
    });

    // Save images locally in public/uploads/patrol_images/[guard_id]/[location_id]
    const uploadDir = path.join(process.cwd(), "public", "uploads", "patrol_images", guard_id, location_id);
    if (!fs.existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    for (const image of images) {
      if (image instanceof File) {
        const bytes = await image.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const fileName = `${Date.now()}_${image.name}`;
        const filePath = path.join(uploadDir, fileName);
        await writeFile(filePath, buffer);

        const imageUrl = `/uploads/patrol_images/${guard_id}/${location_id}/${fileName}`;
        await prisma.patrolImage.create({
          data: {
            report_id: report.id,
            image_url: imageUrl,
          },
        });
      }
    }

    return NextResponse.json({ message: "Report submitted successfully", report_id: report.id }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
