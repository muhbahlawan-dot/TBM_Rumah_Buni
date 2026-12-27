import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import {
  findById,
  isDatabaseConfigured,
  type RoleRecord,
  type UserRecord,
} from "./db";

export const SESSION_COOKIE_NAME = "rb_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface SessionPayload {
  userId: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
}

export interface VerifiedSessionUser extends SessionPayload {
  status: string;
  permissions: string[];
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET belum diatur di environment variable.");
    }
    return new TextEncoder().encode("dev-only-rumah-buni-session-secret-change-me");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.roleName !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      name: typeof payload.name === "string" ? payload.name : "",
      email: payload.email,
      roleId: typeof payload.roleId === "string" ? payload.roleId : "",
      roleName: payload.roleName,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionPayload(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Memverifikasi sesi di server dengan membaca status user dan role terbaru dari Spreadsheet.
 * Digunakan oleh halaman dashboard dan API admin agar perubahan role/nonaktif berlaku seketika.
 */
export async function getVerifiedSessionUser(): Promise<VerifiedSessionUser | null> {
  const payload = await getSessionPayload();
  if (!payload) return null;

  if (!isDatabaseConfigured()) {
    return null;
  }

  try {
    const user = await findById<UserRecord>("Users", payload.userId);
    if (!user || user.status !== "active") {
      return null;
    }

    const role = await findById<RoleRecord>("Roles", user.role_id);
    const roleName = role?.name || "user";
    const permissions = (role?.permissions || "")
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);

    return {
      userId: user.id,
      name: user.name,
      email: user.email,
      roleId: user.role_id,
      roleName,
      status: user.status,
      permissions,
    };
  } catch {
    return null;
  }
}

export function isAdminRole(roleName: string): boolean {
  return roleName.trim().toLowerCase() === "admin";
}

export function isStaffRole(roleName: string): boolean {
  const role = roleName.trim().toLowerCase();
  return role === "admin" || role === "petugas";
}

export function isMemberRole(roleName: string): boolean {
  const role = roleName.trim().toLowerCase();
  return role === "user" || role === "anggota";
}
