export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import PDFDocument from "pdfkit";
import { NextResponse } from "next/server";

import { dbConnect } from "@/lib/db";
import { readSession } from "@/lib/auth";
import { requireMinRole } from "@/lib/rbac";

import Transaction from "@/models/Transaction";
import Wallet from "@/models/Wallet";
import Category from "@/models/Category";

function ymToRange(month?: string | null) {
  if (!month) return { start: new Date("2000-01-01T00:00:00.000Z"), end: new Date() };

  // ✅ validate YYYY-MM
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("Invalid month format. Use YYYY-MM (example: 2026-02)");

  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
  return { start, end };
}

function money(n: number) {
  return `₹${(n || 0).toFixed(2)}`;
}

function safeText(s: any) {
  return String(s ?? "").replace(/\s+/g, " ").trim();
}

function drawTable(
  doc: PDFKit.PDFDocument,
  opts: {
    x: number;
    y: number;
    width: number;
    rowH: number;
    headers: string[];
    rows: (string | number)[][];
    colW: number[];
    headerFill?: boolean;
  }
) {
  const { x, y, width, rowH, headers, rows, colW, headerFill = true } = opts;
  let cy = y;

  // header bg
  if (headerFill) {
    doc.save();
    doc.rect(x, cy, width, rowH).fill("#F3F4F6");
    doc.restore();
  }

  // header text
  doc.fontSize(9).fillColor("#111827");
  let cx = x;
  headers.forEach((h, i) => {
    doc.text(h, cx + 6, cy + 6, { width: colW[i] - 12, lineBreak: false });
    cx += colW[i];
  });

  // rows
  cy += rowH;
  rows.forEach((r, ri) => {
    if (ri % 2 === 0) {
      doc.save();
      doc.rect(x, cy, width, rowH).fill("#FAFAFA");
      doc.restore();
    }
    doc.fillColor("#111827");
    let cxx = x;
    r.forEach((cell, i) => {
      doc.text(String(cell), cxx + 6, cy + 6, { width: colW[i] - 12, ellipsis: true });
      cxx += colW[i];
    });
    cy += rowH;
  });

  // border
  doc.rect(x, y, width, rowH * (rows.length + 1)).strokeColor("#E5E7EB").stroke();

  return cy;
}

export async function GET(req: any) {
  try {
    // ✅ Auth + RBAC
    const u = requireMinRole(readSession(req), "VIEWER");

    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month");
    const { start, end } = ymToRange(month);

    await dbConnect();

    const [wallets, categories, txns] = await Promise.all([
      Wallet.find({ ownerId: u.id, isActive: true }).lean(),
      Category.find({ ownerId: u.id }).lean(),
      Transaction.find({
        createdById: u.id,
        date: { $gte: start, $lt: end },
      })
        .sort({ date: 1 })
        .limit(1200)
        .lean(),
    ]);

    const walletMap = new Map<string, any>();
    wallets.forEach((w: any) => walletMap.set(String(w._id), w));

    const catMap = new Map<string, any>();
    categories.forEach((c: any) => catMap.set(String(c._id), c));

    // Summary
    let income = 0,
      expense = 0;

    // Wallet totals
    const walletTotals = new Map<
      string,
      { income: number; expense: number; transferIn: number; transferOut: number }
    >();

    function ensureWallet(id: string) {
      if (!walletTotals.has(id)) walletTotals.set(id, { income: 0, expense: 0, transferIn: 0, transferOut: 0 });
      return walletTotals.get(id)!;
    }

    // Category totals
    const incomeCats = new Map<string, number>();
    const expenseCats = new Map<string, number>();

    for (const t of txns as any[]) {
      const wid = String(t.walletId);
      const toWid = t.toWalletId ? String(t.toWalletId) : null;
      const cid = t.categoryId ? String(t.categoryId) : null;

      if (t.type === "INCOME") {
        income += t.amount;
        ensureWallet(wid).income += t.amount;
        if (cid) incomeCats.set(cid, (incomeCats.get(cid) || 0) + t.amount);
      }

      if (t.type === "EXPENSE") {
        expense += t.amount;
        ensureWallet(wid).expense += t.amount;
        if (cid) expenseCats.set(cid, (expenseCats.get(cid) || 0) + t.amount);
      }

      if (t.type === "TRANSFER") {
        ensureWallet(wid).transferOut += t.amount;
        if (toWid) ensureWallet(toWid).transferIn += t.amount;
      }
    }

    const net = income - expense;

    // rows: wallet summary
    const walletRows = Array.from(walletTotals.entries()).map(([id, v]) => {
      const name = walletMap.get(id)?.name || "Unknown";
      const movement = v.income - v.expense + v.transferIn - v.transferOut;
      return [
        name,
        money(v.income),
        money(v.expense),
        money(v.transferIn),
        money(v.transferOut),
        money(movement),
      ];
    });

    // rows: category summaries
    const incomeCatRows = Array.from(incomeCats.entries())
      .map(([id, total]) => [catMap.get(id)?.name || "Unknown", money(total)])
      .sort((a: any, b: any) => Number(String(b[1]).replace(/[^\d.]/g, "")) - Number(String(a[1]).replace(/[^\d.]/g, "")))
      .slice(0, 10);

    const expenseCatRows = Array.from(expenseCats.entries())
      .map(([id, total]) => [catMap.get(id)?.name || "Unknown", money(total)])
      .sort((a: any, b: any) => Number(String(b[1]).replace(/[^\d.]/g, "")) - Number(String(a[1]).replace(/[^\d.]/g, "")))
      .slice(0, 10);

    // rows: transactions
    const txnRows = (txns as any[]).map((t) => {
      const w = walletMap.get(String(t.walletId))?.name || "Unknown";
      const c = t.categoryId ? (catMap.get(String(t.categoryId))?.name || "—") : "—";
      const d = new Date(t.date);
      const dateStr = `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1)
        .toString()
        .padStart(2, "0")}/${d.getFullYear()}`;

      const type = t.type;
      const note = safeText(t.note).slice(0, 40);
      const amt = money(t.amount);

      return [dateStr, type, w, c, note || "—", amt];
    });

    // ---------- PDF ----------
    const doc = new PDFDocument({ margin: 36, size: "A4" });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    const done = new Promise<Buffer>((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))));

    // Header
    doc.fillColor("#111827").fontSize(18).text("Cashbook Report", { align: "left" });
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#374151").text(`User: ${u.email}`);
    doc.text(`Period: ${month || "All time"}`);
    doc.text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown(1);

    // Summary box
    doc.save();
    doc.roundedRect(36, doc.y, 523, 70, 10).fill("#F9FAFB");
    doc.restore();

    const y0 = doc.y + 14;
    doc.fillColor("#111827").fontSize(11);
    doc.text(`Income: ${money(income)}`, 52, y0);
    doc.text(`Expense: ${money(expense)}`, 52, y0 + 18);
    doc.text(`Net: ${money(net)}`, 52, y0 + 36);
    doc.fillColor(net >= 0 ? "#065F46" : "#991B1B").fontSize(11);
    doc.text(net >= 0 ? "Profit" : "Loss", 220, y0 + 36);

    doc.y = y0 + 60;
    doc.moveDown(0.6);

    // Wallet Summary
    doc.fillColor("#111827").fontSize(13).text("Wallet Summary");
    doc.moveDown(0.4);

    let cy = doc.y;
    cy = drawTable(doc, {
      x: 36,
      y: cy,
      width: 523,
      rowH: 22,
      headers: ["Wallet", "Income", "Expense", "Transfer In", "Transfer Out", "Movement"],
      colW: [140, 76, 76, 76, 76, 79],
      rows: walletRows.length ? walletRows : [["—", "—", "—", "—", "—", "—"]],
    });

    doc.y = cy + 14;

    // Category Summary
    doc.fillColor("#111827").fontSize(13).text("Category Summary (Top 10)");
    doc.moveDown(0.4);

    const startY = doc.y;
    const leftX = 36;
    const rightX = 310;
    const boxW = 249;

    // Income categories
    doc.fillColor("#111827").fontSize(11).text("Income Categories", leftX, startY);
    const yInc = startY + 14;
    drawTable(doc, {
      x: leftX,
      y: yInc,
      width: boxW,
      rowH: 22,
      headers: ["Category", "Total"],
      colW: [170, 79],
      rows: incomeCatRows.length ? incomeCatRows : [["—", "—"]],
    });

    // Expense categories
    doc.fillColor("#111827").fontSize(11).text("Expense Categories", rightX, startY);
    const yExp = startY + 14;
    drawTable(doc, {
      x: rightX,
      y: yExp,
      width: boxW,
      rowH: 22,
      headers: ["Category", "Total"],
      colW: [170, 79],
      rows: expenseCatRows.length ? expenseCatRows : [["—", "—"]],
    });

    // Move cursor below these boxes
    doc.y = Math.max(yInc, yExp) + 22 * 12 + 18; // approx

    if (doc.y > 700) doc.addPage();

    // Transactions table (multi-page)
    doc.fillColor("#111827").fontSize(13).text("Transactions");
    doc.moveDown(0.4);

    const headers = ["Date", "Type", "Wallet", "Category", "Note", "Amount"];
    const colW = [65, 62, 92, 92, 140, 72];

    let y = doc.y;
    const x = 36;
    const width = 523;
    const rowH = 22;
    const maxRowsPerPage = 24;

    const rows = txnRows.length ? txnRows : [["—", "—", "—", "—", "—", "—"]];

    for (let i = 0; i < rows.length; i += maxRowsPerPage) {
      const pageRows = rows.slice(i, i + maxRowsPerPage);

      if (i > 0) {
        doc.addPage();
        doc.fillColor("#111827").fontSize(13).text("Transactions (cont.)");
        doc.moveDown(0.4);
        y = doc.y;
      }

      y = drawTable(doc, {
        x,
        y,
        width,
        rowH,
        headers,
        colW,
        rows: pageRows,
      });

      doc.y = y + 10;
    }

    // Footer
    doc.fontSize(9).fillColor("#6B7280");
    doc.text("Generated by Cashbook Pro", 36, 800, { align: "left" });

    doc.end();
    const pdf = await done;

    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="cashbook_${month || "all"}.pdf"`,
      },
    });
  } catch (e: any) {
    console.error("PDF_EXPORT_ERROR:", e);
    return NextResponse.json(
      {
        ok: false,
        message: e?.message || "PDF export failed",
        // show stack only in dev
        stack: process.env.NODE_ENV === "development" ? e?.stack : undefined,
      },
      { status: 500 }
    );
  }
}
