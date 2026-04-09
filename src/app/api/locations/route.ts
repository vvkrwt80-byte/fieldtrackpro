import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import * as XLSX from "xlsx";

export async function GET() {
  try {
    const locations = await prisma.location.findMany({
      orderBy: { created_at: "desc" },
    });
    return NextResponse.json(locations);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    let adminId = formData.get("adminId") as string;

    if (!file) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    // Auto-create or fetch an admin if adminId is missing or empty
    let adminUser = await prisma.user.findFirst({ where: { role: "admin" } });
    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          name: "System Admin",
          mobile_number: "0000000000",
          role: "admin",
          status: "approved",
        },
      });
    }
    adminId = adminUser.id;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rawData: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    // ─── Column Finder ──────────────────────────────────────────────────────
    // The Excel may have many unrelated columns (Start Date/Time, Alert Level,
    // Zone Name, etc.).  We only care about KPoint, Latitude, Longitude.
    // Build a mapping from original header -> normalised target key by
    // checking each header against known aliases (case-insensitive, ignoring
    // spaces / underscores / special chars).
    const aliases: Record<string, string[]> = {
      kpoint:    ["kpoint", "kp", "k_point", "k-point", "chainage"],
      latitude:  ["latitude", "lat"],
      longitude: ["longitude", "long", "lng", "lon"],
    };

    // Resolve which raw header corresponds to each target field
    const colMap: Record<string, string> = {}; // target field -> raw header
    if (rawData.length > 0) {
      const rawHeaders = Object.keys(rawData[0]);
      for (const rawHeader of rawHeaders) {
        const cleaned = rawHeader.trim().toLowerCase().replace(/[\s_\-()/]+/g, "");
        for (const [field, patterns] of Object.entries(aliases)) {
          if (!(field in colMap) && patterns.some((p) => cleaned === p)) {
            colMap[field] = rawHeader;
          }
        }
      }
    }

    const missingCols = (["latitude", "longitude"] as const).filter((f) => !(f in colMap));
    if (missingCols.length > 0) {
      return NextResponse.json({
        error: `Required columns not found: ${missingCols.join(", ")}. ` +
               `Upload an Excel with at least 'KPoint', 'Latitude', 'Longitude' columns.`,
      }, { status: 400 });
    }

    // Fetch approved guards to check against ranges
    const guards = await prisma.user.findMany({
      where: { role: "guard", status: "approved" }
    });

    // Extract ONLY KPoint, Latitude, Longitude from every row — ignore everything else
    const locationsToInsert = rawData.map((row) => {
      const rawKp  = colMap["kpoint"]    ? (row[colMap["kpoint"]] ?? null)    : null;
      const rawLat = colMap["latitude"]  ? (row[colMap["latitude"]] ?? null)  : null;
      const rawLng = colMap["longitude"] ? (row[colMap["longitude"]] ?? null) : null;

      const kp  = rawKp !== null && rawKp !== "" ? parseFloat(String(rawKp)) : null;
      const lat = parseFloat(String(rawLat));
      const lng = parseFloat(String(rawLng));

      return {
        location_name: kp !== null && !isNaN(kp) ? `KP ${kp}` : "Unnamed",
        kpoint:    kp,
        latitude:  lat,
        longitude: lng,
        remark:    "",
        created_by: adminId,
      };
    }).filter((l) => !isNaN(l.latitude) && !isNaN(l.longitude));

    if (locationsToInsert.length === 0) {
      return NextResponse.json({
        error: "No valid rows found. Ensure 'Latitude' and 'Longitude' columns contain numeric values.",
      }, { status: 400 });
    }

    let createdCount = 0;

    // Fresh daily upload: clear previous patrol data, assignments, and locations
    await prisma.$transaction(async (tx) => {
      await tx.patrolImage.deleteMany();
      await tx.patrolReport.deleteMany();
      await tx.assignment.deleteMany();
      await tx.location.deleteMany();

      for (const locData of locationsToInsert) {
        const createdLoc = await tx.location.create({ data: locData });
        createdCount++;
        
        // Auto assign logic based on KPoint
        if (locData.kpoint !== null && !isNaN(locData.kpoint)) {
          const validGuards = guards.filter(g => g.kp_start !== null && g.kp_end !== null);
          const matchedGuard = validGuards.find(g => locData.kpoint! >= g.kp_start! && locData.kpoint! <= g.kp_end!);
          
          if (matchedGuard) {
            await tx.assignment.create({
              data: {
                location_id: createdLoc.id,
                guard_id: matchedGuard.id,
                status: "pending"
              }
            });
          }
        }
      }
    });

    return NextResponse.json({ message: "Locations uploaded successfully", count: createdCount });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
