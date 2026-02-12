"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function Topbar() {
  const [me, setMe] = useState<{ email?: string; role?: string; name?: string } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setMe(j.user || null))
      .catch(() => setMe(null));
  }, []);

  return (
    <div className="rounded-2xl border bg-card p-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="font-semibold">Dashboard</div>
        {me?.role ? (
          <Badge variant="secondary" className="rounded-xl">
            {me.role}
          </Badge>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        {me?.email ? <div className="text-sm text-muted-foreground hidden sm:block">{me.email}</div> : null}

        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/dashboard/reports">Reports</Link>
        </Button>

        <Button asChild className="rounded-xl">
          <Link href="/dashboard/transactions">Transactions</Link>
        </Button>
      </div>
    </div>
  );
}
