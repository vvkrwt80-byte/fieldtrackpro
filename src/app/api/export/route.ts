import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import * as XLSX from "xlsx";
import JSZip from "jszip";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format"); // "excel" or "kmz"

    const locations = await prisma.location.findMany({
      include: {
        assignments: {
          include: { guard: true },
          where: { status: { in: ["pending", "completed"] } }
        }
      },
      orderBy: { created_at: "desc" },
    });

    if (format === "excel") {
      const data = locations.map((loc) => {
        const assigned = loc.assignments && loc.assignments.length > 0 ? loc.assignments[0] : null;
        return {
          "KPoint": loc.kpoint ?? "",
          "Location Name": loc.location_name,
          "Latitude": loc.latitude,
          "Longitude": loc.longitude,
          "Remark": loc.remark || "",
          "Assigned Guard Name": assigned ? assigned.guard.name : "Unassigned",
          "Mobile Number": assigned ? assigned.guard.mobile_number : "",
        };
      });

      const sheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, "Locations");

      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

      return new NextResponse(buffer, {
        headers: {
          "Content-Disposition": 'attachment; filename="updated_locations.xlsx"',
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      });
    } else if (format === "kmz") {
      const kmlHeader = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Assigned Locations</name>
    <description>Exported Locations with Guard Assignments</description>`;

      let placemarks = "";
      for (const loc of locations) {
        const assigned = loc.assignments && loc.assignments.length > 0 ? loc.assignments[0] : null;
        const guardName = assigned ? assigned.guard.name : "Unassigned";
        
        // Format: KP x.x + Guard Name, or just Location Name + Guard Name
        let name = loc.kpoint !== null ? `KP ${loc.kpoint} + ${guardName}` : `${loc.location_name} + ${guardName}`;
        
        let desc = `<b>Guard:</b> ${guardName}<br/><b>Mobile:</b> ${assigned ? assigned.guard.mobile_number : "N/A"}<br/><b>Remark:</b> ${loc.remark || "N/A"}<br/>`;

        placemarks += `
    <Placemark>
      <name>${name}</name>
      <description><![CDATA[${desc}]]></description>
      <Point>
        <coordinates>${loc.longitude},${loc.latitude},0</coordinates>
      </Point>
    </Placemark>`;
      }

      const kmlFooter = `
  </Document>
</kml>`;

      const kmlContent = kmlHeader + placemarks + kmlFooter;
      const zip = new JSZip();
      zip.file("doc.kml", kmlContent);
      const zipBuffer = await zip.generateAsync({ type: "uint8array" });

      return new NextResponse(zipBuffer as any, {
        headers: {
          "Content-Disposition": 'attachment; filename="assigned_locations.kmz"',
          "Content-Type": "application/vnd.google-earth.kmz",
        },
      });
    }

    return NextResponse.json({ error: "Invalid format. Use ?format=excel or ?format=kmz" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

