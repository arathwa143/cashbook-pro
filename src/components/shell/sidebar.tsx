"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutGrid, Wallet, Tags, Repeat, BarChart3, Settings } from "lucide-react";
import { Shield } from "lucide-react";
import { Bug } from "lucide-react";



const items = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/dashboard/transactions", label: "Transactions", icon: LayoutGrid },
  { href: "/dashboard/wallets", label: "Wallets", icon: Wallet },
  { href: "/dashboard/categories", label: "Categories", icon: Tags },
  { href: "/dashboard/recurring", label: "Recurring", icon: Repeat },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
  { href: "/dashboard/settings/users", label: "Users", icon: Shield },
  { href: "/dashboard/debug", label: "Debug", icon: Bug },


];

export default function Sidebar() {
  const p = usePathname();
  return (
    <div className="rounded-2xl border bg-card p-3 sticky top-4">
      <div className="px-2 py-2 font-semibold">Cashbook Pro</div>
      <div className="mt-2 space-y-1">
        {items.map((it) => {
          const Icon = it.icon;
          const active = p === it.href;
          return (
            <Link
              key={it.href}
              href={it.href}
              className={cn(
                "flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-muted",
                active && "bg-muted font-medium"
              )}
            >
              <Icon size={16} />
              {it.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
