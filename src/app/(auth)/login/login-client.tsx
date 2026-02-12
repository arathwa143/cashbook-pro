"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function LoginClient() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "/dashboard";

  const [email, setEmail] = useState("admin@cashbook.local");
  const [password, setPassword] = useState("Admin@123");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string>("");

  async function onLogin() {
    setErr("");
    if (!email.trim()) return setErr("Enter email");
    if (!password.trim()) return setErr("Enter password");

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) {
        setErr(j.message || "Invalid email or password");
        return;
      }

      router.replace(next);
      router.refresh();
    } catch {
      setErr("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-background px-4">
      <Card className="w-full max-w-md rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xl font-semibold">Login</div>
            <div className="text-sm text-muted-foreground">Cashbook Pro</div>
          </div>
          <Badge variant="secondary" className="rounded-xl">Secure</Badge>
        </div>

        <div className="mt-6 space-y-3">
          <div>
            <div className="text-sm mb-1">Email</div>
            <Input
              className="rounded-xl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
            />
          </div>

          <div>
            <div className="text-sm mb-1">Password</div>
            <Input
              className="rounded-xl"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              onKeyDown={(e) => {
                if (e.key === "Enter") onLogin();
              }}
            />
          </div>

          {err ? (
            <div className="text-sm text-red-600">{err}</div>
          ) : (
            <div className="text-xs text-muted-foreground">
              Tip: After seed admin, login with <span className="font-medium">admin@cashbook.local</span>
            </div>
          )}

          <Button className="w-full rounded-xl" onClick={onLogin} disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </Button>

          <div className="flex items-center justify-between text-sm text-muted-foreground pt-2">
            <Link className="hover:underline" href="/">
              ← Back to home
            </Link>
            <Link className="hover:underline" href="/dashboard">
              Dashboard
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
