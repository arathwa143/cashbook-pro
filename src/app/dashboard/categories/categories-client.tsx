"use client";

import { useEffect, useMemo, useState } from "react";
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
import { Plus, RefreshCcw, Tags } from "lucide-react";

type Category = { _id: string; name: string; type: "INCOME" | "EXPENSE" };

export default function CategoriesClient() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Category[]>([]);
  const [q, setQ] = useState("");

  // create dialog
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((c) => c.name.toLowerCase().includes(s));
  }, [rows, q]);

  const counts = useMemo(() => {
    const income = rows.filter((r) => r.type === "INCOME").length;
    const expense = rows.filter((r) => r.type === "EXPENSE").length;
    return { income, expense, total: rows.length };
  }, [rows]);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/categories", { cache: "no-store" });
      const j = await res.json();
      setRows(j.rows || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createCategory() {
    if (!name.trim()) return alert("Enter category name");
    setSaving(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, name: name.trim() }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.message || "Create failed");
      setOpen(false);
      setName("");
      await load();
    } catch (e: any) {
      alert(e.message || "Error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xl font-semibold flex items-center gap-2">
            <Tags size={18} /> Categories
          </div>
          <div className="text-sm text-muted-foreground">Income/Expense category master</div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            className="rounded-xl w-[220px]"
            placeholder="Search category..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          <Button variant="secondary" className="rounded-xl" onClick={load} disabled={loading}>
            <RefreshCcw className="mr-2" size={16} />
            Refresh
          </Button>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl">
                <Plus className="mr-2" size={16} /> Add Category
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-lg rounded-2xl">
              <DialogHeader>
                <DialogTitle>Create category</DialogTitle>
              </DialogHeader>

              <div className="space-y-3">
                <div>
                  <div className="text-sm mb-1">Type</div>
                  <Select value={type} onValueChange={(v: any) => setType(v)}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INCOME">INCOME</SelectItem>
                      <SelectItem value="EXPENSE">EXPENSE</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="text-sm mb-1">Name</div>
                  <Input className="rounded-xl" value={name} onChange={(e) => setName(e.target.value)} />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="secondary" className="rounded-xl" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button className="rounded-xl" onClick={createCategory} disabled={saving}>
                    {saving ? "Creating..." : "Create"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Total</div>
          <div className="mt-1 text-2xl font-semibold">{counts.total}</div>
        </Card>
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Income</div>
          <div className="mt-1 text-2xl font-semibold">{counts.income}</div>
        </Card>
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Expense</div>
          <div className="mt-1 text-2xl font-semibold">{counts.expense}</div>
        </Card>
      </div>

      <Card className="rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="text-base font-semibold">Category list</div>
          <Badge variant="secondary" className="rounded-xl">{filtered.length} shown</Badge>
        </div>

        <Separator className="my-3" />

        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Name</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={2} className="py-10 text-center text-muted-foreground">
                    {loading ? "Loading..." : "No categories yet."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((c) => (
                  <TableRow key={c._id}>
                    <TableCell>
                      <Badge
                        variant={c.type === "INCOME" ? "default" : "destructive"}
                        className="rounded-xl"
                      >
                        {c.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{c.name}</TableCell>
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
