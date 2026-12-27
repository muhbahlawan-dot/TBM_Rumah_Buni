import { NextResponse } from "next/server";
import { getVerifiedSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getVerifiedSessionUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: {
      id: user.userId,
      name: user.name,
      email: user.email,
      roleName: user.roleName,
    },
  });
}
