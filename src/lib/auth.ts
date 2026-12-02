import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { dbQuery } from "./db";

export const SESSION_COOKIE_NAME = "siberkasif_session";

export interface SessionUser {
  id: number;
  email: string;
  username: string;
  role: "admin" | "student";
  gradeLevelId: number | null;
  gradeLevelName: string | null;
  allowAllGrades: boolean;
  dailyLimit: number;
  xpPoints: number;
  isActive: boolean;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "siberkasif-dev-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: {
  userId: number;
  role: "admin" | "student";
  username: string;
}): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<{ userId: number; role: "admin" | "student"; username: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId === "number" &&
      (payload.role === "admin" || payload.role === "student") &&
      typeof payload.username === "string"
    ) {
      return {
        userId: payload.userId,
        role: payload.role,
        username: payload.username,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const decoded = await verifySessionToken(token);
  if (!decoded) return null;

  const res = await dbQuery<{
    id: number;
    email: string;
    username: string;
    role: "admin" | "student";
    grade_level_id: number | null;
    grade_level_name: string | null;
    allow_all_grades: boolean;
    daily_limit: number;
    xp_points: number;
    is_active: boolean;
  }>(
    `SELECT u.id, u.email, u.username, u.role, u.grade_level_id,
            g.name AS grade_level_name, u.allow_all_grades,
            u.daily_limit, u.xp_points, u.is_active
     FROM users u
     LEFT JOIN grade_levels g ON g.id = u.grade_level_id
     WHERE u.id = $1 LIMIT 1`,
    [decoded.userId]
  );

  const row = res.rows[0];
  if (!row || !row.is_active) return null;

  return {
    id: row.id,
    email: row.email,
    username: row.username,
    role: row.role,
    gradeLevelId: row.grade_level_id,
    gradeLevelName: row.grade_level_name,
    allowAllGrades: row.allow_all_grades,
    dailyLimit: row.daily_limit,
    xpPoints: row.xp_points,
    isActive: row.is_active,
  };
}
