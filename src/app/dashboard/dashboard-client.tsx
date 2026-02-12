"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Wallet = { _id: string; name: string };
type Category = { _id: string; name: string };
type Txn = {
  _id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  walletId: string;
  toWalletId?: string;
  categoryId?: string;
  amount: number;
  note?: string;
  date: string;
};

function monthKey(d: Date) {
  return format(d, "yyyy-MM");
}
function monthStartISO(ym: string) {
  return new Date(`${ym}-01T00:00:00.000Z`).toISOString();
}
function monthEndISO(ym: string) {
  const s = new Date(`${ym}-01T00:00:00.000Z`);
  const e = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + 1, 1));
  return e.toISOString();
}
function money(n: number) {
  return `₹${(n || 0).toFixed(2)}`;
}
function fmtDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1)
    .toString()
    .padStart(2, "0")}/${d.getFullYear()}`;
}

export default function DashboardClient() {
  const [loading, setLoading] = useState(true);
  const [month] = useState(() => monthKey(new Date()));

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [txns, setTxns] = useState<Txn[]>([]);

  const walletMap = useMemo(() => new Map(wallets.map((w) => [w._id, w.name])), [wallets]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c._id, c.name])), [categories]);

  async function load() {
    setLoading(true);
    try {
      const [w, c] = await Promise.all([
        fetch("/api/wallets", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/categories", { cache: "no-store" }).then((r) => r.json()),
      ]);
      setWallets(w.rows || []);
      setCategories(c.rows || []);

      const url = new URL("/api/transactions", window.location.origin);
      url.searchParams.set("from", monthStartISO(month));
      url.searchParams.set("to", monthEndISO(month));

      const t = await fetch(url.toString(), { cache: "no-store" }).then((r) => r.json());
      const list: Txn[] = (t.rows || []).sort((a: any, b: any) => +new Date(b.date) - +new Date(a.date));
      setTxns(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const summary = useMemo(() => {
    let income = 0, expense = 0;
    for (const t of txns) {
      if (t.type === "INCOME") income += t.amount;
      if (t.type === "EXPENSE") expense += t.amount;
    }
    return { income, expense, net: income - expense, count: txns.length };
  }, [txns]);

  const recent = txns.slice(0, 8);

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xl font-semibold">Overview</div>
          <div className="text-sm text-muted-foreground">
            Current month snapshot • <span className="font-medium">{month}</span>
          </div>
        </div>

        <div className="flex gap-2">
          <Button asChild className="rounded-xl">
            <Link href="/dashboard/transactions">Add Transaction</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-xl">
            <Link href="/dashboard/reports">View Reports</Link>
          </Button>
        </div>
      </div>

      {/* summary cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Income</div>
          <div className="mt-1 text-2xl font-semibold">{money(summary.income)}</div>
        </Card>

        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Expense</div>
          <div className="mt-1 text-2xl font-semibold">{money(summary.expense)}</div>
        </Card>

        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Net</div>
          <div className="mt-1 text-2xl font-semibold">{money(summary.net)}</div>
          <div className="mt-2">
            <Badge variant={summary.net >= 0 ? "default" : "destructive"} className="rounded-xl">
              {summary.net >= 0 ? "Profit" : "Loss"}
            </Badge>
          </div>
        </Card>

        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Transactions</div>
          <div className="mt-1 text-2xl font-semibold">{summary.count}</div>
        </Card>
      </div>

      {/* quick cards */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card className="rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Wallets</div>
            <Badge variant="secondary" className="rounded-xl">{wallets.length}</Badge>
          </div>
          <Separator className="my-3" />
          <div className="space-y-2">
            {(wallets.slice(0, 5)).map((w) => (
              <div key={w._id} className="flex items-center justify-between text-sm">
                <div className="font-medium">{w.name}</div>
                <Badge variant="secondary" className="rounded-xl">Active</Badge>
              </div>
            ))}
            {wallets.length === 0 ? (
              <div className="text-sm text-muted-foreground">{loading ? "Loading..." : "No wallets yet."}</div>
            ) : null}
          </div>
          <div className="pt-3">
            <Button asChild variant="outline" className="rounded-xl w-full">
              <Link href="/dashboard/wallets">Manage Wallets</Link>
            </Button>
          </div>
        </Card>

        <Card className="rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Categories</div>
            <Badge variant="secondary" className="rounded-xl">{categories.length}</Badge>
          </div>
          <Separator className="my-3" />
          <div className="space-y-2">
            {(categories.slice(0, 6)).map((c) => (
              <div key={c._id} className="flex items-center justify-between text-sm">
                <div className="font-medium">{c.name}</div>
              </div>
            ))}
            {categories.length === 0 ? (
              <div className="text-sm text-muted-foreground">{loading ? "Loading..." : "No categories yet."}</div>
            ) : null}
          </div>
          <div className="pt-3">
            <Button asChild variant="outline" className="rounded-xl w-full">
              <Link href="/dashboard/categories">Manage Categories</Link>
            </Button>
          </div>
        </Card>

        <Card className="rounded-2xl p-4">
          <div className="font-semibold">Exports</div>
          <div className="text-sm text-muted-foreground mt-1">Download this month</div>
          <Separator className="my-3" />
          <div className="grid grid-cols-2 gap-2">
            <Button
              className="rounded-xl"
              variant="outline"
              onClick={() => window.open(`/api/export/csv?month=${encodeURIComponent(month)}`, "_blank")}
            >
              CSV
            </Button>
            <Button
              className="rounded-xl"
              onClick={() => window.open(`/api/export/pdf?month=${encodeURIComponent(month)}`, "_blank")}
            >
              PDF
            </Button>
          </div>
          <div className="pt-3">
            <Button asChild variant="secondary" className="rounded-xl w-full">
              <Link href="/dashboard/reports">Open Reports</Link>
            </Button>
          </div>
        </Card>
      </div>

      {/* recent transactions */}
      <Card className="rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="font-semibold">Recent Transactions</div>
          <Button asChild variant="outline" className="rounded-xl">
            <Link href="/dashboard/transactions">View all</Link>
          </Button>
        </div>

        <Separator className="my-3" />

        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Wallet</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {recent.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    {loading ? "Loading..." : "No transactions this month."}
                  </TableCell>
                </TableRow>
              ) : (
                recent.map((t) => (
                  <TableRow key={t._id}>
                    <TableCell>{fmtDate(t.date)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={t.type === "INCOME" ? "default" : t.type === "EXPENSE" ? "destructive" : "secondary"}
                        className="rounded-xl"
                      >
                        {t.type}
                      </Badge>
                    </TableCell>
                    <TableCell>{walletMap.get(t.walletId) || "Unknown"}</TableCell>
                    <TableCell>
                      {t.type === "TRANSFER"
                        ? `→ ${t.toWalletId ? walletMap.get(t.toWalletId) || "Unknown" : "—"}`
                        : (t.categoryId ? catMap.get(t.categoryId) : "—") || "—"}
                    </TableCell>
                    <TableCell className="max-w-[260px] truncate">{t.note || "—"}</TableCell>
                    <TableCell className="text-right font-medium">{money(t.amount)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
