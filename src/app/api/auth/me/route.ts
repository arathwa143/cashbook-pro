import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";

export async function GET(req: any) {
  const user = readSession(req);
  return NextResponse.json({ ok: true, user });
}
