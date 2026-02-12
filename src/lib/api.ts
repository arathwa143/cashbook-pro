import { NextResponse } from "next/server";

export function ok(data: any = {}) {
  return NextResponse.json({ ok: true, ...data });
}

export function fail(message: string, status = 500, extra: any = {}) {
  return NextResponse.json({ ok: false, message, ...extra }, { status });
}

export function safeError(e: any) {
  const msg =
    e?.message ||
    (typeof e === "string" ? e : "UNKNOWN_ERROR");
  return msg;
}
