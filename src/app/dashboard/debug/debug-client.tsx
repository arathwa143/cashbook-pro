"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default function DebugClient() {
  const [health, setHealth] = useState<any>(null);
  const [db, setDb] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const h = await fetch("/api/debug/health", { cache: "no-store" }).then((r) => r.json());
      const d = await fetch("/api/debug/db-check", { cache: "no-store" }).then((r) => r.json());
      setHealth(h);
      setDb(d);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xl font-semibold">Debug</div>
          <div className="text-sm text-muted-foreground">Check env, DB, session, counts</div>
        </div>
        <Button className="rounded-xl" variant="secondary" onClick={load} disabled={loading}>
          {loading ? "Checking..." : "Re-check"}
        </Button>
      </div>

      <Card className="rounded-2xl p-4">
        <div className="font-semibold">Health</div>
        <Separator className="my-3" />
        <pre className="text-xs whitespace-pre-wrap break-words">
          {JSON.stringify(health, null, 2)}
        </pre>
      </Card>

      <Card className="rounded-2xl p-4">
        <div className="font-semibold">DB Check</div>
        <Separator className="my-3" />
        <pre className="text-xs whitespace-pre-wrap break-words">
          {JSON.stringify(db, null, 2)}
        </pre>
      </Card>
    </div>
  );
}
