import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

const createQuestionSchema = z.object({
  testType: z.enum(["pre", "post"]),
  gradeLevelId: z.coerce.number().int().positive().nullable().optional(),
  topicId: z.coerce.number().int().positive().nullable().optional(),
  questionText: z.string().trim().min(5, "Soru metni en az 5 karakter olmalıdır."),
  options: z.array(z.string().trim().min(1)).length(4, "4 cevap seçeneği girilmelidir."),
  correctIndex: z.coerce.number().int().min(0).max(3),
  explanation: z.string().trim().default(""),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const res = await dbQuery(
    `SELECT q.*, t.title AS topic_title, g.name AS grade_level_name
     FROM test_questions q
     LEFT JOIN topics t ON t.id = q.topic_id
     LEFT JOIN grade_levels g ON g.id = q.grade_level_id
     ORDER BY q.test_type ASC, q.id DESC`
  );
  return NextResponse.json({ questions: res.rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const body = await request.json();
  const parsed = createQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Geçersiz soru verisi." },
      { status: 400 }
    );
  }
  const res = await dbQuery(
    `INSERT INTO test_questions
      (test_type, grade_level_id, topic_id, question_text, options, correct_index, explanation)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
     RETURNING *`,
    [
      parsed.data.testType,
      parsed.data.gradeLevelId ?? null,
      parsed.data.topicId ?? null,
      parsed.data.questionText,
      JSON.stringify(parsed.data.options),
      parsed.data.correctIndex,
      parsed.data.explanation,
    ]
  );
  return NextResponse.json({ question: res.rows[0] }, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Geçersiz soru ID." }, { status: 400 });
  }
  await dbQuery(`DELETE FROM test_questions WHERE id = $1`, [id]);
  return NextResponse.json({ message: "Soru silindi." });
}
