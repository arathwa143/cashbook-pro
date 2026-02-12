"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, RefreshCcw, Wallet as WalletIcon, UserCheck, UserX } from "lucide-react";

type Wallet = {
  _id: string;
  name: string;
  currency?: string;
  openingBalance?: number;
  isActive: boolean;
  createdAt?: string;
};

function money(n: number) {
  return `₹${(n || 0).toFixed(2)}`;
}

export default function WalletsClient() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Wallet[]>([]);
  const [q, setQ] = useState("");

  // create dialog
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((w) => w.name.toLowerCase().includes(s));
  }, [rows, q]);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/wallets", { cache: "no-store" });
      const j = await res.json();
      setRows(j.rows || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createWallet() {
    if (!name.trim()) return alert("Enter wallet name");
    const ob = Number(openingBalance || 0);
    if (Number.isNaN(ob)) return alert("Opening balance must be a number");

    setSaving(true);
    try {
      const res = await fetch("/api/wallets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, currency, openingBalance: ob, isActive: true }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.message || "Create failed");

      setOpen(false);
      setName("");
      setCurrency("INR");
      setOpeningBalance("0");
      await load();
    } catch (e: any) {
      alert(e.message || "Error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(id: string, next: boolean) {
    // MANAGER+ required by API
    const prev = rows;
    setRows((p) => p.map((w) => (w._id === id ? { ...w, isActive: next } : w)));

    try {
      const res = await fetch("/api/wallets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: next }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.message || "Update failed");
    } catch (e: any) {
      setRows(prev);
      alert(e.message || "Failed");
    }
  }

  const activeCount = rows.filter((r) => r.isActive).length;

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xl font-semibold flex items-center gap-2">
            <WalletIcon size={18} /> Wallets
          </div>
          <div className="text-sm text-muted-foreground">
            Create and manage wallets (Cash, Bank, UPI)
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            className="rounded-xl w-[220px]"
            placeholder="Search wallet..."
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
                <Plus className="mr-2" size={16} /> Add Wallet
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-lg rounded-2xl">
              <DialogHeader>
                <DialogTitle>Create wallet</DialogTitle>
              </DialogHeader>

              <div className="space-y-3">
                <div>
                  <div className="text-sm mb-1">Wallet name</div>
                  <Input className="rounded-xl" value={name} onChange={(e) => setName(e.target.value)} placeholder="Cash / Bank / UPI" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-sm mb-1">Currency</div>
                    <Select value={currency} onValueChange={setCurrency}>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INR">INR</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <div className="text-sm mb-1">Opening balance</div>
                    <Input className="rounded-xl" value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} />
                    <div className="text-xs text-muted-foreground mt-1">Just for reference</div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="secondary" className="rounded-xl" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button className="rounded-xl" onClick={createWallet} disabled={saving}>
                    {saving ? "Creating..." : "Create"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* stats */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Total wallets</div>
          <div className="mt-1 text-2xl font-semibold">{rows.length}</div>
        </Card>
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Active</div>
          <div className="mt-1 text-2xl font-semibold">{activeCount}</div>
        </Card>
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Opening (sum)</div>
          <div className="mt-1 text-2xl font-semibold">
            {money(rows.reduce((a, b) => a + (b.openingBalance || 0), 0))}
          </div>
        </Card>
      </div>

      {/* table */}
      <Card className="rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="text-base font-semibold">Wallet list</div>
          <Badge variant="secondary" className="rounded-xl">
            {filtered.length} shown
          </Badge>
        </div>

        <Separator className="my-3" />

        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Currency</TableHead>
                <TableHead className="text-right">Opening</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    {loading ? "Loading..." : "No wallets yet."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((w) => (
                  <TableRow key={w._id}>
                    <TableCell className="font-medium">{w.name}</TableCell>
                    <TableCell>{w.currency || "INR"}</TableCell>
                    <TableCell className="text-right">{money(w.openingBalance || 0)}</TableCell>
                    <TableCell>
                      <Badge variant={w.isActive ? "default" : "secondary"} className="rounded-xl">
                        {w.isActive ? "Active" : "Disabled"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant={w.isActive ? "outline" : "secondary"}
                        className="rounded-xl"
                        onClick={() => {
                          const next = !w.isActive;
                          if (!confirm(`${next ? "Activate" : "Deactivate"} ${w.name}?`)) return;
                          toggleActive(w._id, next);
                        }}
                      >
                        {w.isActive ? (
                          <>
                            <UserX className="mr-2" size={16} /> Deactivate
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
          Note: Activate/Deactivate requires <span className="font-medium">MANAGER+</span> role.
        </div>
      </Card>
    </div>
  );
}
