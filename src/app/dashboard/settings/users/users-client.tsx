"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RefreshCcw, Plus, Shield, UserX, UserCheck } from "lucide-react";

type Role = "ADMIN" | "MANAGER" | "STAFF" | "VIEWER";
type UserRow = {
  _id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt?: string;
};

function fmtDate(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1)
    .toString()
    .padStart(2, "0")}/${d.getFullYear()}`;
}

export default function AdminUsersClient() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<UserRow[]>([]);
  const [meRole, setMeRole] = useState<Role>("VIEWER");

  const [open, setOpen] = useState(false);

  // create form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("STAFF");
  const [saving, setSaving] = useState(false);

  // search
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((u) => u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s));
  }, [rows, q]);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const j = await res.json();
      if (!j.ok) throw new Error(j.message || "Failed");
      setRows(j.rows || []);
      setMeRole(j.me?.role || "VIEWER");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createUser() {
    if (!name.trim()) return alert("Enter name");
    if (!email.trim()) return alert("Enter email");
    if (password.length < 6) return alert("Password min 6 chars");

    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.message || "Create failed");

      setOpen(false);
      setName(""); setEmail(""); setPassword(""); setRole("STAFF");
      await load();
    } catch (e: any) {
      alert(e.message || "Error");
    } finally {
      setSaving(false);
    }
  }

  async function updateUser(id: string, patch: Partial<UserRow>) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const j = await res.json();
    if (!j.ok) throw new Error(j.message || "Update failed");
  }

  if (meRole !== "ADMIN") {
    return (
      <Card className="rounded-2xl p-6">
        <div className="flex items-center gap-2 text-red-600 font-semibold">
          <Shield size={18} /> Admin only
        </div>
        <div className="mt-2 text-sm text-muted-foreground">
          You need ADMIN role to manage users.
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xl font-semibold">Admin Users</div>
          <div className="text-sm text-muted-foreground">Create staff, assign roles, deactivate users</div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            className="rounded-xl w-[240px]"
            placeholder="Search name or email..."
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
                <Plus className="mr-2" size={16} />
                Create User
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg rounded-2xl">
              <DialogHeader>
                <DialogTitle>Create new user</DialogTitle>
              </DialogHeader>

              <div className="space-y-3">
                <div>
                  <div className="text-sm mb-1">Name</div>
                  <Input className="rounded-xl" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <div className="text-sm mb-1">Email</div>
                  <Input className="rounded-xl" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-sm mb-1">Password</div>
                    <Input
                      className="rounded-xl"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <div className="text-xs text-muted-foreground mt-1">Min 6 characters</div>
                  </div>
                  <div>
                    <div className="text-sm mb-1">Role</div>
                    <Select value={role} onValueChange={(v: any) => setRole(v)}>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ADMIN">ADMIN</SelectItem>
                        <SelectItem value="MANAGER">MANAGER</SelectItem>
                        <SelectItem value="STAFF">STAFF</SelectItem>
                        <SelectItem value="VIEWER">VIEWER</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="secondary" className="rounded-xl" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button className="rounded-xl" onClick={createUser} disabled={saving}>
                    {saving ? "Creating..." : "Create"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="text-base font-semibold">Users</div>
          <Badge variant="secondary" className="rounded-xl">{filtered.length} users</Badge>
        </div>

        <Separator className="my-3" />

        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    {loading ? "Loading..." : "No users found."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((u) => (
                  <TableRow key={u._id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>

                    <TableCell>
                      <Select
                        value={u.role}
                        onValueChange={async (v: any) => {
                          const prev = u.role;
                          setRows((p) => p.map((x) => (x._id === u._id ? { ...x, role: v } : x)));
                          try {
                            await updateUser(u._id, { role: v });
                          } catch (e: any) {
                            alert(e.message || "Failed");
                            setRows((p) => p.map((x) => (x._id === u._id ? { ...x, role: prev } : x)));
                          }
                        }}
                      >
                        <SelectTrigger className="w-[160px] rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ADMIN">ADMIN</SelectItem>
                          <SelectItem value="MANAGER">MANAGER</SelectItem>
                          <SelectItem value="STAFF">STAFF</SelectItem>
                          <SelectItem value="VIEWER">VIEWER</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>

                    <TableCell>
                      <Badge variant={u.isActive ? "default" : "secondary"} className="rounded-xl">
                        {u.isActive ? "Active" : "Disabled"}
                      </Badge>
                    </TableCell>

                    <TableCell>{fmtDate(u.createdAt)}</TableCell>

                    <TableCell className="text-right">
                      <Button
                        variant={u.isActive ? "outline" : "secondary"}
                        className="rounded-xl"
                        onClick={async () => {
                          const next = !u.isActive;
                          if (!confirm(`${next ? "Activate" : "Deactivate"} ${u.email}?`)) return;

                          const prev = u.isActive;
                          setRows((p) => p.map((x) => (x._id === u._id ? { ...x, isActive: next } : x)));

                          try {
                            await updateUser(u._id, { isActive: next });
                          } catch (e: any) {
                            alert(e.message || "Failed");
                            setRows((p) => p.map((x) => (x._id === u._id ? { ...x, isActive: prev } : x)));
                          }
                        }}
                      >
                        {u.isActive ? (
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
      </Card>
    </div>
  );
}
