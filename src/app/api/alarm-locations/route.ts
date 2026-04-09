import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type AlarmRow = {
  KPoint: number | null;
  Latitude: number;
  Longitude: number;
  "Zone Name": string;
  Remarks: string;
};

function cleanKPoint(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const str = String(value).trim();
  const plusMatch = str.match(/^(\d+)\+(\d{1,6})$/);
  if (plusMatch) {
    const [, left, right] = plusMatch;
    const padded = right.padStart(3, "0");
    return Number(`${left}.${padded}`);
  }
  const cleaned = str.replace(/[^0-9.\-]/g, "");
  const num = Number(cleaned);
  return Number.isNaN(num) ? null : num;
}

function cleanCoordinate(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const str = String(value).trim();
  const dir = str.match(/([NSEW])/i)?.[1]?.toUpperCase();
  const cleaned = str.replace(/[^0-9.\-]/g, "");
  const num = Number(cleaned);
  if (Number.isNaN(num)) return null;
  if (dir === "S" || dir === "W") return -num;
  return num;
}

export async function POST(req: Request) {
  try {
    const { rows } = await req.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "rows array is required" }, { status: 400 });
    }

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

    const guards = await prisma.user.findMany({
      where: { role: "guard", status: "approved" },
    });

    const validRows = rows
      .map((row: AlarmRow) => {
        const kp = cleanKPoint(row.KPoint);
        const lat = cleanCoordinate(row.Latitude);
        const lng = cleanCoordinate(row.Longitude);
        if (lat === null || lng === null) return null;
        return {
          kpoint: kp,
          latitude: lat,
          longitude: lng,
          zone: row["Zone Name"] || "Zone",
          remark: row.Remarks || "",
        };
      })
      .filter(Boolean) as { kpoint: number | null; latitude: number; longitude: number; zone: string; remark: string }[];

    if (validRows.length === 0) {
      return NextResponse.json({ error: "No valid coordinates in payload" }, { status: 400 });
    }

    let createdCount = 0;
    let high = 0;
    let medium = 0;
    let low = 0;

    // track per-guard assignment counts for load-balanced fallback
    const guardLoad: Record<string, number> = Object.fromEntries(guards.map((g) => [g.id, 0]));

    await prisma.$transaction(async (tx) => {
      await tx.patrolImage.deleteMany();
      await tx.patrolReport.deleteMany();
      await tx.assignment.deleteMany();
      await tx.location.deleteMany();

      for (const row of validRows) {
        const location = await tx.location.create({
          data: {
            location_name: `${row.zone} · KP ${row.kpoint ?? "NA"}`,
            kpoint: row.kpoint,
            latitude: row.latitude,
            longitude: row.longitude,
            remark: row.remark,
            created_by: adminUser.id,
          },
        });
        createdCount++;

        if (row.remark.toLowerCase().includes("high")) high++;
        else if (row.remark.toLowerCase().includes("medium")) medium++;
        else low++;

        // Auto-assign to guard: first try range match, else fallback to least-loaded approved guard
        let matchedGuard =
          row.kpoint !== null && !Number.isNaN(row.kpoint)
            ? guards.find(
                (g) =>
                  g.kp_start !== null &&
                  g.kp_end !== null &&
                  row.kpoint! >= (g.kp_start as number) &&
                  row.kpoint! <= (g.kp_end as number),
              )
            : null;

        if (!matchedGuard && guards.length > 0) {
          // pick guard with minimum current load
          const sorted = [...guards].sort((a, b) => (guardLoad[a.id] ?? 0) - (guardLoad[b.id] ?? 0));
          matchedGuard = sorted[0];
        }

        if (matchedGuard) {
          await tx.assignment.create({
            data: {
              location_id: location.id,
              guard_id: matchedGuard.id,
              status: "pending",
            },
          });
          guardLoad[matchedGuard.id] = (guardLoad[matchedGuard.id] ?? 0) + 1;
        }
      }
    });

    return NextResponse.json({
      message: "Locations refreshed from alarm processing",
      created: createdCount,
      spread: { high, medium, low },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
