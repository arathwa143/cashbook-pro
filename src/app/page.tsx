import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Shield, Wallet, BarChart3, Repeat, FileDown } from "lucide-react";

const features = [
  { icon: Wallet, title: "Multi-wallet", desc: "Cash, Bank, UPI, any number of wallets." },
  { icon: BarChart3, title: "Monthly Reports", desc: "Wallet-wise & category-wise summary." },
  { icon: Repeat, title: "Recurring", desc: "Auto-create daily/weekly/monthly entries." },
  { icon: FileDown, title: "CSV / PDF Export", desc: "One-click exports for sharing & backup." },
  { icon: Shield, title: "RBAC Security", desc: "Admin/Manager/Staff/Viewer roles." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* top bar */}
      <header className="border-b bg-background">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div className="font-semibold text-lg">Cashbook Pro</div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="rounded-xl">
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild className="rounded-xl">
              <Link href="/dashboard">Open Dashboard</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-center">
          <div>
            <Badge variant="secondary" className="rounded-xl">Minimal • Fast • Secure</Badge>
            <h1 className="mt-3 text-3xl md:text-4xl font-bold leading-tight">
              Multi-wallet Cashbook + Expense Tracker for real businesses.
            </h1>
            <p className="mt-3 text-muted-foreground">
              Track income/expense, manage categories, view monthly reports, export CSV/PDF,
              and automate recurring entries — with role-based access.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Button asChild className="rounded-xl">
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
              <Button asChild variant="outline" className="rounded-xl">
                <Link href="/login">Login</Link>
              </Button>
            </div>

            <div className="mt-6 space-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} /> Clean UI + Shadcn components
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} /> Next.js 15 App Router + MongoDB
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} /> Exports + recurring automation
              </div>
            </div>
          </div>

          <Card className="rounded-2xl p-6">
            <div className="text-sm font-semibold">What you get</div>
            <div className="mt-4 grid grid-cols-1 gap-3">
              {features.map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.title} className="flex items-start gap-3 rounded-xl border p-3">
                    <div className="mt-0.5">
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className="font-medium">{f.title}</div>
                      <div className="text-sm text-muted-foreground">{f.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </section>

      {/* footer */}
      <footer className="border-t">
        <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground flex items-center justify-between">
          <div>© {new Date().getFullYear()} Cashbook Pro</div>
          <div className="flex gap-4">
            <Link className="hover:underline" href="/dashboard/reports">Reports</Link>
            <Link className="hover:underline" href="/dashboard/transactions">Transactions</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
