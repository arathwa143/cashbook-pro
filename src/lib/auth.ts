import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const COOKIE_NAME = "session";

export function readSession(req?: any) {
  try {
    const token =
      // route handlers: req.cookies may exist
      req?.cookies?.get?.(COOKIE_NAME)?.value ||
      // app router server: cookies()
      cookies().get(COOKIE_NAME)?.value;

    if (!token) return null;
    if (!process.env.JWT_SECRET) return null;

    const payload = jwt.verify(token, process.env.JWT_SECRET) as any;
    return {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
  } catch {
    return null;
  }
}
