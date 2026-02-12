"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default function SettingsClient() {
  const [me, setMe] = useState<any>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setMe(j.user || null))
      .catch(() => setMe(null));
  }, []);

  const month = new Date();
  const ym = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;

  return (
    <div className="space-y-4">
      <div>
        <div className="text-xl font-semibold">Settings</div>
        <div className="text-sm text-muted-foreground">Profile, exports, and admin links</div>
      </div>

      <Card className="rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="font-semibold">Profile</div>
          {me?.role ? (
            <Badge variant="secondary" className="rounded-xl">{me.role}</Badge>
          ) : null}
        </div>
        <Separator className="my-3" />
        <div className="text-sm">
          <div><span className="text-muted-foreground">Name:</span> {me?.name || "—"}</div>
          <div><span className="text-muted-foreground">Email:</span> {me?.email || "—"}</div>
        </div>
      </Card>

      <Card className="rounded-2xl p-4">
        <div className="font-semibold">Exports</div>
        <div className="text-sm text-muted-foreground mt-1">Download this month</div>
        <Separator className="my-3" />
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="rounded-xl"
            onClick={() => window.open(`/api/export/csv?month=${encodeURIComponent(ym)}`, "_blank")}
          >
            Export CSV
          </Button>
          <Button
            className="rounded-xl"
            onClick={() => window.open(`/api/export/pdf?month=${encodeURIComponent(ym)}`, "_blank")}
          >
            Export PDF
          </Button>
        </div>
      </Card>

      <Card className="rounded-2xl p-4">
        <div className="font-semibold">Admin</div>
        <div className="text-sm text-muted-foreground mt-1">User management</div>
        <Separator className="my-3" />
        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/dashboard/settings/users">Open Admin Users</Link>
        </Button>
      </Card>
    </div>
  );
}
