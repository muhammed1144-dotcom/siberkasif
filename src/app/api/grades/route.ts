import { NextResponse } from "next/server";
import { dbQuery } from "@/lib/db";

export async function GET() {
  try {
    const res = await dbQuery<{
      id: number;
      name: string;
      code: string;
      description: string;
      sort_order: number;
    }>(
      `SELECT id, name, code, description, sort_order
       FROM grade_levels
       ORDER BY sort_order ASC, id ASC`
    );
    return NextResponse.json({ grades: res.rows });
  } catch (error) {
    console.error("Grades GET error:", error);
    return NextResponse.json(
      { error: "Sınıf seviyeleri yüklenemedi." },
      { status: 500 }
    );
  }
}
