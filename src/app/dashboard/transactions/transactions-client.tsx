"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, Plus, Repeat2, RefreshCcw, Pencil, Trash2 } from "lucide-react";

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
  return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}/${d.getFullYear()}`;
}

export default function TransactionsClient() {
  const [loading, setLoading] = useState(true);

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [rows, setRows] = useState<Txn[]>([]);

  const [month, setMonth] = useState<string>(() => monthKey(new Date()));
  const [walletId, setWalletId] = useState<string>("ALL");
  const [type, setType] = useState<string>("ALL");

  // dialogs
  const [openAdd, setOpenAdd] = useState(false);
  const [openTransfer, setOpenTransfer] = useState(false);
  const [editRow, setEditRow] = useState<Txn | null>(null);

  const walletMap = useMemo(() => new Map(wallets.map((w) => [w._id, w])), [wallets]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c._id, c])), [categories]);

  const monthOptions = useMemo(() => {
    const out: string[] = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      out.push(monthKey(dt));
    }
    return out;
  }, []);

  async function load() {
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
      let list: Txn[] = t.rows || [];

      if (type !== "ALL") list = list.filter((x) => x.type === type);
      list.sort((a, b) => +new Date(b.date) - +new Date(a.date));
      setRows(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, walletId, type]);

  const totals = useMemo(() => {
    let income = 0, expense = 0, transfer = 0;
    rows.forEach((r) => {
      if (r.type === "INCOME") income += r.amount;
      if (r.type === "EXPENSE") expense += r.amount;
      if (r.type === "TRANSFER") transfer += r.amount;
    });
    return { income, expense, net: income - expense, transfer, count: rows.length };
  }, [rows]);

  async function createTxn(payload: any) {
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const j = await res.json();
    if (!j.ok) throw new Error(j.message || "Create failed");
  }

  async function patchTxn(id: string, patch: any) {
    const res = await fetch("/api/transactions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const j = await res.json();
    if (!j.ok) throw new Error(j.message || "Update failed");
  }

  async function deleteTxn(id: string) {
    const res = await fetch(`/api/transactions?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const j = await res.json();
    if (!j.ok) throw new Error(j.message || "Delete failed");
  }

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xl font-semibold">Transactions</div>
          <div className="text-sm text-muted-foreground">Add, edit, transfer between wallets</div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-[140px] rounded-xl">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((m) => (
                <SelectItem key={m} value={m}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={walletId} onValueChange={setWalletId}>
            <SelectTrigger className="w-[170px] rounded-xl">
              <SelectValue placeholder="Wallet" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All wallets</SelectItem>
              {wallets.map((w) => (
                <SelectItem key={w._id} value={w._id}>{w.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-[150px] rounded-xl">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All types</SelectItem>
              <SelectItem value="INCOME">Income</SelectItem>
              <SelectItem value="EXPENSE">Expense</SelectItem>
              <SelectItem value="TRANSFER">Transfer</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="secondary" className="rounded-xl" onClick={load} disabled={loading}>
            <RefreshCcw className="mr-2" size={16} /> Refresh
          </Button>

          {/* Add */}
          <Dialog open={openAdd} onOpenChange={setOpenAdd}>
            <DialogTrigger asChild>
              <Button className="rounded-xl">
                <Plus className="mr-2" size={16} /> Add
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg rounded-2xl">
              <DialogHeader>
                <DialogTitle>Add Transaction</DialogTitle>
              </DialogHeader>
              <TxnForm
                mode="ADD"
                wallets={wallets}
                categories={categories}
                onSubmit={async (payload) => {
                  await createTxn(payload);
                  setOpenAdd(false);
                  await load();
                }}
              />
            </DialogContent>
          </Dialog>

          {/* Transfer */}
          <Dialog open={openTransfer} onOpenChange={setOpenTransfer}>
            <DialogTrigger asChild>
              <Button variant="outline" className="rounded-xl">
                <Repeat2 className="mr-2" size={16} /> Transfer
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg rounded-2xl">
              <DialogHeader>
                <DialogTitle>Transfer Between Wallets</DialogTitle>
              </DialogHeader>
              <TransferForm
                wallets={wallets}
                onSubmit={async (payload) => {
                  await createTxn(payload);
                  setOpenTransfer(false);
                  await load();
                }}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* totals */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Income</div>
          <div className="mt-1 text-2xl font-semibold">{money(totals.income)}</div>
        </Card>
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Expense</div>
          <div className="mt-1 text-2xl font-semibold">{money(totals.expense)}</div>
        </Card>
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Net</div>
          <div className="mt-1 text-2xl font-semibold">{money(totals.net)}</div>
          <div className="mt-2">
            <Badge variant={totals.net >= 0 ? "default" : "destructive"} className="rounded-xl">
              {totals.net >= 0 ? "Profit" : "Loss"}
            </Badge>
          </div>
        </Card>
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Transfer</div>
          <div className="mt-1 text-2xl font-semibold">{money(totals.transfer)}</div>
        </Card>
        <Card className="rounded-2xl p-4">
          <div className="text-sm text-muted-foreground">Count</div>
          <div className="mt-1 text-2xl font-semibold">{totals.count}</div>
        </Card>
      </div>

      <Card className="rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="text-base font-semibold">List</div>
          <div className="text-sm text-muted-foreground">{month}</div>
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
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                    {loading ? "Loading..." : "No transactions found."}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => (
                  <TableRow key={r._id}>
                    <TableCell>{fmtDate(r.date)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          r.type === "INCOME" ? "default" : r.type === "EXPENSE" ? "destructive" : "secondary"
                        }
                        className="rounded-xl"
                      >
                        {r.type}
                      </Badge>
                    </TableCell>
                    <TableCell>{walletMap.get(r.walletId)?.name || "Unknown"}</TableCell>
                    <TableCell>
                      {r.type === "TRANSFER" ? (
                        <span className="text-muted-foreground">
                          → {r.toWalletId ? (walletMap.get(r.toWalletId)?.name || "Unknown") : "—"}
                        </span>
                      ) : (
                        catMap.get(r.categoryId || "")?.name || "—"
                      )}
                    </TableCell>
                    <TableCell className="max-w-[260px] truncate">{r.note || "—"}</TableCell>
                    <TableCell className="text-right font-medium">{money(r.amount)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="rounded-xl">
                            <MoreVertical size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => setEditRow(r)}
                            className="gap-2"
                          >
                            <Pencil size={14} /> Edit
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={async () => {
                              if (!confirm("Delete this transaction? (Manager+ only)")) return;
                              await deleteTxn(r._id);
                              await load();
                            }}
                            className="gap-2 text-red-600"
                          >
                            <Trash2 size={14} /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Edit dialog */}
      <Dialog open={!!editRow} onOpenChange={(v) => !v && setEditRow(null)}>
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
          </DialogHeader>

          {editRow && (
            <TxnForm
              mode="EDIT"
              wallets={wallets}
              categories={categories}
              initial={editRow}
              onSubmit={async (patch) => {
                await patchTxn(editRow._id, patch);
                setEditRow(null);
                await load();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** ------------------ Forms ------------------ **/

function TxnForm({
  mode,
  wallets,
  categories,
  initial,
  onSubmit,
}: {
  mode: "ADD" | "EDIT";
  wallets: Wallet[];
  categories: Category[];
  initial?: Txn;
  onSubmit: (payload: any) => Promise<void>;
}) {
  const [type, setType] = useState<"INCOME" | "EXPENSE">(initial?.type === "EXPENSE" ? "EXPENSE" : "INCOME");
  const [walletId, setWalletId] = useState<string>(initial?.walletId || wallets[0]?._id || "");
  const [categoryId, setCategoryId] = useState<string>(initial?.categoryId || "");
  const [amount, setAmount] = useState<string>(initial ? String(initial.amount) : "");
  const [note, setNote] = useState<string>(initial?.note || "");
  const [date, setDate] = useState<string>(() => {
    const d = initial?.date ? new Date(initial.date) : new Date();
    return format(d, "yyyy-MM-dd");
  });
  const [saving, setSaving] = useState(false);

  const filteredCats = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  useEffect(() => {
    // set default category when switching types
    if (!categoryId || !filteredCats.find((c) => c._id === categoryId)) {
      setCategoryId(filteredCats[0]?._id || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  async function submit() {
    if (!walletId) return alert("Select wallet");
    if (!amount || Number(amount) <= 0) return alert("Enter valid amount");
    if (!categoryId) return alert("Select category");
    setSaving(true);
    try {
      const payload = {
        type,
        walletId,
        categoryId,
        amount: Number(amount),
        note,
        date: new Date(date + "T00:00:00.000Z"),
      };
      await onSubmit(payload);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-sm mb-1">Type</div>
          <Select value={type} onValueChange={(v: any) => setType(v)}>
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INCOME">Income</SelectItem>
              <SelectItem value="EXPENSE">Expense</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <div className="text-sm mb-1">Wallet</div>
          <Select value={walletId} onValueChange={setWalletId}>
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder="Select wallet" />
            </SelectTrigger>
            <SelectContent>
              {wallets.map((w) => (
                <SelectItem key={w._id} value={w._id}>
                  {w.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <div className="text-sm mb-1">Category</div>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger className="rounded-xl">
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            {filteredCats.map((c) => (
              <SelectItem key={c._id} value={c._id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-sm mb-1">Amount</div>
          <Input className="rounded-xl" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
        </div>
        <div>
          <div className="text-sm mb-1">Date</div>
          <Input className="rounded-xl" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      <div>
        <div className="text-sm mb-1">Note</div>
        <Input className="rounded-xl" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button onClick={submit} disabled={saving} className="rounded-xl">
          {saving ? "Saving..." : mode === "ADD" ? "Create" : "Update"}
        </Button>
      </div>
    </div>
  );
}

function TransferForm({
  wallets,
  onSubmit,
}: {
  wallets: Wallet[];
  onSubmit: (payload: any) => Promise<void>;
}) {
  const [fromWalletId, setFromWalletId] = useState<string>(wallets[0]?._id || "");
  const [toWalletId, setToWalletId] = useState<string>(wallets[1]?._id || wallets[0]?._id || "");
  const [amount, setAmount] = useState<string>("");
  const [note, setNote] = useState<string>("Transfer");
  const [date, setDate] = useState<string>(() => format(new Date(), "yyyy-MM-dd"));
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!fromWalletId || !toWalletId) return alert("Select wallets");
    if (fromWalletId === toWalletId) return alert("From and To wallet must be different");
    if (!amount || Number(amount) <= 0) return alert("Enter valid amount");

    setSaving(true);
    try {
      await onSubmit({
        type: "TRANSFER",
        walletId: fromWalletId,
        toWalletId,
        amount: Number(amount),
        note,
        date: new Date(date + "T00:00:00.000Z"),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-sm mb-1">From Wallet</div>
          <Select value={fromWalletId} onValueChange={setFromWalletId}>
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {wallets.map((w) => (
                <SelectItem key={w._id} value={w._id}>
                  {w.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <div className="text-sm mb-1">To Wallet</div>
          <Select value={toWalletId} onValueChange={setToWalletId}>
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {wallets.map((w) => (
                <SelectItem key={w._id} value={w._id}>
                  {w.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-sm mb-1">Amount</div>
          <Input className="rounded-xl" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
        </div>
        <div>
          <div className="text-sm mb-1">Date</div>
          <Input className="rounded-xl" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      <div>
        <div className="text-sm mb-1">Note</div>
        <Input className="rounded-xl" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      <div className="flex justify-end pt-2">
        <Button onClick={submit} disabled={saving} className="rounded-xl">
          {saving ? "Saving..." : "Create Transfer"}
        </Button>
      </div>
    </div>
  );
}
