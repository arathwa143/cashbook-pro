"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, addWeeks, addMonths, format } from "date-fns";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, RefreshCcw, Repeat, UserCheck, UserX } from "lucide-react";

type Wallet = { _id: string; name: string };
type Category = { _id: string; name: string; type: "INCOME" | "EXPENSE" };

type Rule = {
  _id: string;
  isActive: boolean;
  pattern: "DAILY" | "WEEKLY" | "MONTHLY";
  interval: number;
  nextRunAt: string;
  template: {
    type: "INCOME" | "EXPENSE" | "TRANSFER";
    walletId: string;
    toWalletId?: string;
    categoryId?: string;
    amount: number;
    note?: string;
  };
  createdAt?: string;
};

function money(n: number) {
  return `₹${(n || 0).toFixed(2)}`;
}

function previewNextDates(start: Date, pattern: Rule["pattern"], interval: number, count = 5) {
  const out: Date[] = [];
  let d = start;
  for (let i = 0; i < count; i++) {
    out.push(d);
    if (pattern === "DAILY") d = addDays(d, interval);
    if (pattern === "WEEKLY") d = addWeeks(d, interval);
    if (pattern === "MONTHLY") d = addMonths(d, interval);
  }
  return out;
}

export default function RecurringClient() {
  const [loading, setLoading] = useState(true);
  const [rules, setRules] = useState<Rule[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // wizard
  const [pattern, setPattern] = useState<Rule["pattern"]>("MONTHLY");
  const [interval, setInterval] = useState("1");
  const [nextRunAt, setNextRunAt] = useState(() => format(new Date(), "yyyy-MM-dd"));

  const [type, setType] = useState<Rule["template"]["type"]>("EXPENSE");
  const [walletId, setWalletId] = useState("");
  const [toWalletId, setToWalletId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("0");
  const [note, setNote] = useState("");

  const walletMap = useMemo(() => new Map(wallets.map((w) => [w._id, w.name])), [wallets]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c._id, c])), [categories]);

  const filteredCats = useMemo(() => {
    if (type === "TRANSFER") return [];
    return categories.filter((c) => c.type === (type === "INCOME" ? "INCOME" : "EXPENSE"));
  }, [categories, type]);

  const preview = useMemo(() => {
    const start = new Date(nextRunAt + "T00:00:00.000Z");
    return previewNextDates(start, pattern, Math.max(1, Number(interval || 1)));
  }, [nextRunAt, pattern, interval]);

  async function load() {
    setLoading(true);
    try {
      const [w, c, r] = await Promise.all([
        fetch("/api/wallets", { cache: "no-store" }).then((x) => x.json()),
        fetch("/api/categories", { cache: "no-store" }).then((x) => x.json()),
        fetch("/api/recurring", { cache: "no-store" }).then((x) => x.json()),
      ]);
      setWallets(w.rows || []);
      setCategories(c.rows || []);
      setRules(r.rows || []);

      const firstW = (w.rows || [])[0]?._id;
      if (!walletId && firstW) setWalletId(firstW);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // default category
    if (type !== "TRANSFER") {
      const ok = filteredCats.find((x) => x._id === categoryId);
      if (!ok) setCategoryId(filteredCats[0]?._id || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  async function createRule() {
    if (!walletId) return alert("Select wallet");
    if (!amount || Number(amount) <= 0) return alert("Enter valid amount");
    if (type === "TRANSFER") {
      if (!toWalletId) return alert("Select To wallet");
      if (toWalletId === walletId) return alert("From and To wallet must differ");
    } else {
      if (!categoryId) return alert("Select category");
    }

    setSaving(true);
    try {
      const payload = {
        isActive: true,
        pattern,
        interval: Math.max(1, Number(interval || 1)),
        nextRunAt: new Date(nextRunAt + "T00:00:00.000Z"),
        template: {
          type,
          walletId,
          toWalletId: type === "TRANSFER" ? toWalletId : undefined,
          categoryId: type !== "TRANSFER" ? categoryId : undefined,
          amount: Number(amount),
          note,
        },
      };

      const res = await fetch("/api/recurring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.message || "Create failed");

      setOpen(false);
      setNote("");
      setAmount("0");
      await load();
    } catch (e: any) {
      alert(e.message || "Error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(id: string, next: boolean) {
    // MANAGER+ required by API
    const prev = rules;
    setRules((p) => p.map((r) => (r._id === id ? { ...r, isActive: next } : r)));
    try {
      const res = await fetch("/api/recurring", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: next }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.message || "Update failed");
    } catch (e: any) {
      setRules(prev);
      alert(e.message || "Failed");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xl font-semibold flex items-center gap-2">
            <Repeat size={18} /> Recurring
          </div>
          <div className="text-sm text-muted-foreground">Auto-create transactions on schedule</div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button variant="secondary" className="rounded-xl" onClick={load} disabled={loading}>
            <RefreshCcw className="mr-2" size={16} /> Refresh
          </Button>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl">
                <Plus className="mr-2" size={16} /> Create Rule
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-2xl rounded-2xl">
              <DialogHeader>
                <DialogTitle>Create recurring rule</DialogTitle>
              </DialogHeader>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Card className="rounded-2xl p-4">
                  <div className="font-semibold">Schedule</div>
                  <Separator className="my-3" />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-sm mb-1">Pattern</div>
                      <Select value={pattern} onValueChange={(v: any) => setPattern(v)}>
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="DAILY">DAILY</SelectItem>
                          <SelectItem value="WEEKLY">WEEKLY</SelectItem>
                          <SelectItem value="MONTHLY">MONTHLY</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <div className="text-sm mb-1">Interval</div>
                      <Input className="rounded-xl" value={interval} onChange={(e) => setInterval(e.target.value)} />
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="text-sm mb-1">Next run date</div>
                    <Input className="rounded-xl" type="date" value={nextRunAt} onChange={(e) => setNextRunAt(e.target.value)} />
                  </div>

                  <div className="mt-4">
                    <div className="text-sm font-medium">Preview next dates</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {preview.map((d, i) => (
                        <Badge key={i} variant="secondary" className="rounded-xl">
                          {format(d, "dd MMM yyyy")}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </Card>

                <Card className="rounded-2xl p-4">
                  <div className="font-semibold">Transaction Template</div>
                  <Separator className="my-3" />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-sm mb-1">Type</div>
                      <Select value={type} onValueChange={(v: any) => setType(v)}>
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="INCOME">INCOME</SelectItem>
                          <SelectItem value="EXPENSE">EXPENSE</SelectItem>
                          <SelectItem value="TRANSFER">TRANSFER</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <div className="text-sm mb-1">Amount</div>
                      <Input className="rounded-xl" value={amount} onChange={(e) => setAmount(e.target.value)} />
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="text-sm mb-1">{type === "TRANSFER" ? "From wallet" : "Wallet"}</div>
                    <Select value={walletId} onValueChange={setWalletId}>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue placeholder="Select wallet" />
                      </SelectTrigger>
                      <SelectContent>
                        {wallets.map((w) => (
                          <SelectItem key={w._id} value={w._id}>{w.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {type === "TRANSFER" ? (
                    <div className="mt-3">
                      <div className="text-sm mb-1">To wallet</div>
                      <Select value={toWalletId} onValueChange={setToWalletId}>
                        <SelectTrigger className="rounded-xl">
                          <SelectValue placeholder="Select To wallet" />
                        </SelectTrigger>
                        <SelectContent>
                          {wallets.map((w) => (
                            <SelectItem key={w._id} value={w._id}>{w.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <div className="text-sm mb-1">Category</div>
                      <Select value={categoryId} onValueChange={setCategoryId}>
                        <SelectTrigger className="rounded-xl">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredCats.map((c) => (
                            <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="mt-3">
                    <div className="text-sm mb-1">Note</div>
                    <Input className="rounded-xl" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
                  </div>

                  <div className="flex justify-end gap-2 pt-4">
                    <Button variant="secondary" className="rounded-xl" onClick={() => setOpen(false)}>
                      Cancel
                    </Button>
                    <Button className="rounded-xl" onClick={createRule} disabled={saving}>
                      {saving ? "Creating..." : "Create Rule"}
                    </Button>
                  </div>
                </Card>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="text-base font-semibold">Rules</div>
          <Badge variant="secondary" className="rounded-xl">{rules.length} rules</Badge>
        </div>

        <Separator className="my-3" />

        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Pattern</TableHead>
                <TableHead>Next Run</TableHead>
                <TableHead>Template</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    {loading ? "Loading..." : "No recurring rules yet."}
                  </TableCell>
                </TableRow>
              ) : (
                rules.map((r) => (
                  <TableRow key={r._id}>
                    <TableCell>
                      <Badge variant={r.isActive ? "default" : "secondary"} className="rounded-xl">
                        {r.isActive ? "Active" : "Paused"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="rounded-xl">
                        {r.pattern} / {r.interval}
                      </Badge>
                    </TableCell>
                    <TableCell>{format(new Date(r.nextRunAt), "dd MMM yyyy")}</TableCell>
                    <TableCell className="text-sm">
                      <span className="font-medium">{r.template.type}</span>{" "}
                      • {money(r.template.amount)} • {walletMap.get(r.template.walletId) || "Wallet"}
                      {r.template.type === "TRANSFER" && r.template.toWalletId
                        ? ` → ${walletMap.get(r.template.toWalletId) || "To"}`
                        : ""}
                      {r.template.categoryId ? ` • ${catMap.get(r.template.categoryId)?.name || "Category"}` : ""}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant={r.isActive ? "outline" : "secondary"}
                        className="rounded-xl"
                        onClick={() => {
                          const next = !r.isActive;
                          if (!confirm(`${next ? "Activate" : "Pause"} this rule?`)) return;
                          toggleActive(r._id, next);
                        }}
                      >
                        {r.isActive ? (
                          <>
                            <UserX className="mr-2" size={16} /> Pause
                          </>
                        ) : (
                          <>
                            <UserCheck className="mr-2" size={16} /> Activate
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="pt-3 text-xs text-muted-foreground">
          Note: Pause/Activate requires <span className="font-medium">MANAGER+</span>.
        </div>
      </Card>
    </div>
  );
}
