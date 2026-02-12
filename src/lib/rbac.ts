const ORDER = ["VIEWER", "STAFF", "MANAGER", "ADMIN"] as const;

type Role = (typeof ORDER)[number];

export function requireMinRole(session: any, min: Role) {
  if (!session) throw new Error("UNAUTHENTICATED");

  const a = ORDER.indexOf(session.role as Role);
  const b = ORDER.indexOf(min);

  if (a < 0) throw new Error("FORBIDDEN");
  if (a < b) throw new Error("FORBIDDEN");

  return session;
}
