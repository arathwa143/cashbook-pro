"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Download, RefreshCcw } from "lucide-react";

type Wallet = { _id: string; name: string; currency?: string };
type Category = { _id: string; name: string; type: "INCOME" | "EXPENSE" };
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
  // YYYY-MM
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
function inr(n: number) {
  return `₹${n.toFixed(2)}`;
}

export default function ReportsClient() {
  const [loading, setLoading] = useState(true);

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [txns, setTxns] = useState<Txn[]>([]);

  const [month, setMonth] = useState<string>(() => monthKey(new Date()));
  const [walletId, setWalletId] = useState<string>("ALL");

  async function fetchAll() {
    setLoading(true);
    try {
      const [w, c] = await Promise.all([
        fetch("/api/wallets", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/categories", { cache: "no-store" }).then((r) => r.json()),
      ]);

      setWallets(w.rows || []);
      setCategories(c.rows || []);

      const from = monthStartISO(month);
      const to = monthEndISO(month);

      const url = new URL("/api/transactions", window.location.origin);
      url.searchParams.set("from", from);
      url.searchParams.set("to", to);
      if (walletId !== "ALL") url.searchParams.set("walletId", walletId);

      const t = await fetch(url.toString(), { cache: "no-store" }).then((r) => r.json());
      setTxns(t.rows || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, walletId]);

  const walletMap = useMemo(() => {
    const m = new Map<string, Wallet>();
    wallets.forEach((w) => m.set(w._id, w));
    return m;
  }, [wallets]);

  const categoryMap = useMemo(() => {
    const m = new Map<string, Category>();
    categories.forEach((c) => m.set(c._id, c));
    return m;
  }, [categories]);

  // Summary totals (income/expense/net)
  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;

    for (const t of txns) {
      if (t.type === "INCOME") income += t.amount;
      if (t.type === "EXPENSE") expense += t.amount;
      // TRANSFER doesn't change net, but changes wallets; excluded here.
    }

    return { income, expense, net: income - expense, count: txns.length };
  }, [txns]);

  // Wallet-wise totals including transfers impact
  const walletTotals = useMemo(() => {
    // opening is not included; this is period movement only
    const totals = new Map<string, { income: number; expense: number; transferIn: number; transferOut: number }>();

    function ensure(id: string) {
      if (!totals.has(id)) totals.set(id, { income: 0, expense: 0, transferIn: 0, transferOut: 0 });
      return totals.get(id)!;
    }

    for (const t of txns) {
      if (t.type === "INCOME") ensure(t.walletId).income += t.amount;
      if (t.type === "EXPENSE") ensure(t.walletId).expense += t.amount;

      if (t.type === "TRANSFER") {
        ensure(t.walletId).transferOut += t.amount;
        if (t.toWalletId) ensure(t.toWalletId).transferIn += t.amount;
      }
    }

    const rows = Array.from(totals.entries()).map(([id, v]) => {
      const w = walletMap.get(id);
      const name = w?.name || "Unknown Wallet";
      const movement = v.income - v.expense + v.transferIn - v.transferOut;
      return { walletId: id, name, ...v, movement };
    });

    rows.sort((a, b) => Math.abs(b.movement) - Math.abs(a.movement));
    return rows;
  }, [txns, walletMap]);

  // Category-wise totals (income categories + expense categories)
  const categoryTotals = useMemo(() => {
    const incomeMap = new Map<string, number>();
    const expenseMap = new Map<string, number>();

    for (const t of txns) {
      if (!t.categoryId) continue;
      if (t.type === "INCOME") incomeMap.set(t.categoryId, (incomeMap.get(t.categoryId) || 0) + t.amount);
      if (t.type === "EXPENSE") expenseMap.set(t.categoryId, (expenseMap.get(t.categoryId) || 0) + t.amount);
    }

    const incomeRows = Array.from(incomeMap.entries()).map(([id, total]) => ({
      categoryId: id,
      name: categoryMap.get(id)?.name || "Unknown",
      total,
    }));
    const expenseRows = Array.from(expenseMap.entries()).map(([id, total]) => ({
      categoryId: id,
      name: categoryMap.get(id)?.name || "Unknown",
      total,
    }));

    incomeRows.sort((a, b) => b.total - a.total);
    expenseRows.sort((a, b) => b.total - a.total);

    return { incomeRows, expenseRows };
  }, [txns, categoryMap]);

  const topExpense = categoryTotals.expenseRows[0]?.total || 0;
  const topIncome = categoryTotals.incomeRows[0]?.total || 0;

  function exportCSV() {
    const url = `/api/export/csv?month=${encodeURIComponent(month)}`;
    window.open(url, "_blank");
  }
  function exportPDF() {
    const url = `/api/export/pdf?month=${encodeURIComponent(month)}`;
    window.open(url, "_blank");
  }

  // quick month options: last 12 months
  const monthOptions = useMemo(() => {
    const out: string[] = [];
    const d = new Date();
    for (let i = 0; i < 12; i++) {
      const dt = new Date(d.getFullYear(), d.getMonth() - i, 1);
      out.push(monthKey(dt));
    }
    return out;
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xl font-semibold">Reports</div>
          <div className="text-sm text-muted-foreground">Monthly summary by wallet and category</div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-[160px] rounded-xl">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={walletId} onValueChange={setWalletId}>
            <SelectTrigger className="w-[180px] rounded-xl">
              <SelectValue placeholder="Wallet" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All wallets</SelectItem>
              {wallets.map((w) => (
                <SelectItem key={w._id} value={w._id}>
                  {w.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="secondary" className="rounded-xl" onClick={fetchAll} disabled={loading}>
            <RefreshCcw className="mr-2" size={16} />
            Refresh
          </Button>

          <Button className="rounded-xl" variant="outline" onClick={exportCSV}>
            <Download className="mr-2" size={16} />
            CSV
          </Button>

          <Button className="rounded-xl" onClick={exportPDF}>
            <Download className="mr-2" size={16} />
            PDF
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Income</div>
          <div className="mt-1 text-2xl font-semibold">{inr(summary.income)}</div>
        </Card>
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Expense</div>
          <div className="mt-1 text-2xl font-semibold">{inr(summary.expense)}</div>
        </Card>
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Net</div>
          <div className="mt-1 text-2xl font-semibold">{inr(summary.net)}</div>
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Wallet wise */}
        <Card className="rounded-2xl p-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-base font-semibold">Wallet-wise</div>
              <div className="text-sm text-muted-foreground">Period movement (includes transfers)</div>
            </div>
            <Badge variant="secondary" className="rounded-xl">
              {month}
            </Badge>
          </div>

          <Separator className="my-3" />

          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Wallet</TableHead>
                  <TableHead className="text-right">Income</TableHead>
                  <TableHead className="text-right">Expense</TableHead>
                  <TableHead className="text-right">Transfer In</TableHead>
                  <TableHead className="text-right">Transfer Out</TableHead>
                  <TableHead className="text-right">Movement</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {walletTotals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      {loading ? "Loading..." : "No data for this month."}
                    </TableCell>
                  </TableRow>
                ) : (
                  walletTotals.map((r) => (
                    <TableRow key={r.walletId}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="text-right">{inr(r.income)}</TableCell>
                      <TableCell className="text-right">{inr(r.expense)}</TableCell>
                      <TableCell className="text-right">{inr(r.transferIn)}</TableCell>
                      <TableCell className="text-right">{inr(r.transferOut)}</TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant={r.movement >= 0 ? "default" : "destructive"}
                          className="rounded-xl"
                        >
                          {inr(r.movement)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>

        {/* Category wise */}
        <Card className="rounded-2xl p-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-base font-semibold">Category-wise</div>
              <div className="text-sm text-muted-foreground">Top categories this month</div>
            </div>
            <div className="flex gap-2">
              <Badge variant="secondary" className="rounded-xl">
                Top Income: {inr(topIncome)}
              </Badge>
              <Badge variant="secondary" className="rounded-xl">
                Top Expense: {inr(topExpense)}
              </Badge>
            </div>
          </div>

          <Separator className="my-3" />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border p-2">
              <div className="px-2 py-1 text-sm font-semibold">Income Categories</div>
              <Separator className="my-2" />
              <Table>
                <TableBody>
                  {categoryTotals.incomeRows.length === 0 ? (
                    <TableRow>
                      <TableCell className="text-muted-foreground py-6 text-center">
                        No income categories used.
                      </TableCell>
                    </TableRow>
                  ) : (
                    categoryTotals.incomeRows.slice(0, 10).map((r) => (
                      <TableRow key={r.categoryId}>
                        <TableCell className="font-medium">{r.name}</TableCell>
                        <TableCell className="text-right">{inr(r.total)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="rounded-xl border p-2">
              <div className="px-2 py-1 text-sm font-semibold">Expense Categories</div>
              <Separator className="my-2" />
              <Table>
                <TableBody>
                  {categoryTotals.expenseRows.length === 0 ? (
                    <TableRow>
                      <TableCell className="text-muted-foreground py-6 text-center">
                        No expense categories used.
                      </TableCell>
                    </TableRow>
                  ) : (
                    categoryTotals.expenseRows.slice(0, 10).map((r) => (
                      <TableRow key={r.categoryId}>
                        <TableCell className="font-medium">{r.name}</TableCell>
                        <TableCell className="text-right">{inr(r.total)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </Card>
      </div>

      {/* Helpful note */}
      <Card className="rounded-2xl p-4">
        <div className="text-sm text-muted-foreground">
          Note: Transfers don&apos;t affect net profit/loss, but they affect wallet movement.
        </div>
      </Card>
    </div>
  );
}
