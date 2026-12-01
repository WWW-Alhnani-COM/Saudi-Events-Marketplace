import { NextResponse } from "next/server";
import { FieldValue, FieldPath } from "firebase-admin/firestore";
import { requireAdmin } from "../../../lib/firebase/admin-server";

async function requireFinanceAdmin(request: Request) {
  const context = await requireAdmin(request);
  const profile = await context.db.doc("users/" + context.caller.uid).get();
  const data = profile.data();
  if (data?.role === "admin_staff" && !(Array.isArray(data.permissions) && data.permissions.includes("finance.manage"))) {
    throw new Error("FINANCE_PERMISSION_REQUIRED");
  }
  return context;
}

const money = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number * 100) / 100 : 0;
};
const orderGross = (order: Record<string, unknown>) => {
  const items = Array.isArray(order.items) ? order.items as Array<Record<string, unknown>> : [];
  const total = items.reduce((sum, item) => sum + money(item.total), 0);
  return Math.round(total * 100) / 100;
};

export async function GET(request: Request) {
  try {
    const { db } = await requireFinanceAdmin(request);
    const [settings, ledger, payouts, invoices, expenses, auditLogs, orders] = await Promise.all([
      db.doc("platformSettings/finance").get(),
      db.collection("financialEntries").orderBy("createdAt", "desc").limit(300).get(),
      db.collection("payoutRequests").orderBy("createdAt", "desc").limit(300).get(),
      db.collection("invoices").orderBy("createdAt", "desc").limit(300).get(),
      db.collection("expenses").orderBy("createdAt", "desc").limit(300).get(),
      db.collection("financeAuditLogs").orderBy("createdAt", "desc").limit(300).get(),
      db.collection("orders").where("status", "==", "completed").limit(500).get(),
    ]);
    const config = settings.exists ? settings.data()! : { commissionRateBps: null, currency: "SAR" };
    return NextResponse.json({
      config,
      entries: ledger.docs.map(d => ({ id: d.id, ...d.data() })),
      payouts: payouts.docs.map(d => ({ id: d.id, ...d.data() })),
      invoices: invoices.docs.map(d => ({ id: d.id, ...d.data() })),
      expenses: expenses.docs.map(d => ({ id: d.id, ...d.data() })),
      auditLogs: auditLogs.docs.map(d => ({ id: d.id, ...d.data() })),
      completedOrders: orders.size,
      completedOrdersMayHaveMore: orders.size === 500,
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "AUTH_REQUIRED" ? 401 : code === "ADMIN_REQUIRED" || code === "FINANCE_PERMISSION_REQUIRED" ? 403 : code.includes("not configured") ? 503 : 500;
    return NextResponse.json({ error: code === "AUTH_REQUIRED" ? "يلزم تسجيل الدخول." : code === "FINANCE_PERMISSION_REQUIRED" ? "لا تملك صلاحية إدارة الشؤون المالية." : "تعذر تحميل البيانات المالية." }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const { db, caller } = await requireFinanceAdmin(request);
    const body = await request.json() as { action?: string; commissionRatePercent?: number; payoutId?: string; decision?: string; title?: string; category?: string; amount?: number; note?: string };
    if (body.action === "set_commission") {
      const rate = Number(body.commissionRatePercent);
      if (!Number.isFinite(rate) || rate < 0 || rate > 50) return NextResponse.json({ error: "نسبة العمولة يجب أن تكون بين 0 و50 بالمئة." }, { status: 400 });
      const settingsRef = db.doc("platformSettings/finance");
      const auditRef = db.collection("financeAuditLogs").doc();
      await db.runTransaction(async tx => {
        tx.set(settingsRef, {
          commissionRateBps: Math.round(rate * 100),
          commissionRatePercent: Math.round(rate * 100) / 100,
          currency: "SAR",
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: caller.uid,
          demoMode: true,
        }, { merge: true });
        tx.create(auditRef, {
          actorUid: caller.uid, action: "finance.commission_updated", entity: "platformSettings",
          entityId: "finance", details: { commissionRatePercent: Math.round(rate * 100) / 100 },
          createdAt: FieldValue.serverTimestamp(), demoMode: true,
        });
      });
      return NextResponse.json({ ok: true, commissionRatePercent: Math.round(rate * 100) / 100 });
    }

    if (body.action === "add_expense") {
      const title = String(body.title || "").trim();
      const category = String(body.category || "other");
      const amount = Math.round(Number(body.amount) * 100) / 100;
      const note = String(body.note || "").trim();
      if (!title || title.length > 120 || !["operations", "marketing", "support", "other"].includes(category)
        || !Number.isFinite(amount) || amount <= 0 || amount > 100000000 || note.length > 1000) {
        return NextResponse.json({ error: "تحقق من عنوان المصروف وتصنيفه ومبلغه." }, { status: 400 });
      }
      const expenseRef = db.collection("expenses").doc();
      const auditRef = db.collection("financeAuditLogs").doc();
      await db.runTransaction(async tx => {
        tx.create(expenseRef, {
          title, category, amount, note, currency: "SAR", status: "recorded_demo",
          createdAt: FieldValue.serverTimestamp(), createdBy: caller.uid, demoMode: true,
          notice: "مصروف تجريبي داخلي لا يمثل حركة بنكية أو دفعاً فعلياً.",
        });
        tx.create(auditRef, {
          actorUid: caller.uid, action: "finance.expense_created", entity: "expenses",
          entityId: expenseRef.id, details: { title, category, amount },
          createdAt: FieldValue.serverTimestamp(), demoMode: true,
        });
      });
      return NextResponse.json({ ok: true, expenseId: expenseRef.id }, { status: 201 });
    }

    if (body.action === "reconcile_completed") {
      const settings = await db.doc("platformSettings/finance").get();
      const configuredRateBps = Number(settings.data()?.commissionRateBps);
      if (!settings.exists || !Number.isInteger(configuredRateBps) || configuredRateBps < 0 || configuredRateBps > 5000) {
        return NextResponse.json({ error: "حدد نسبة عمولة المنصة أولاً من الإعدادات المالية." }, { status: 409 });
      }
      const settingsRef = db.doc("platformSettings/finance");
      const cursor = String(settings.data()?.reconcileCursor || "");
      const rateBps = cursor ? Number(settings.data()?.reconcileRateBps ?? configuredRateBps) : configuredRateBps;
      let completedQuery = db.collection("orders").where("status", "==", "completed").orderBy(FieldPath.documentId()).limit(100);
      if (cursor) completedQuery = completedQuery.startAfter(cursor) as typeof completedQuery;
      const completed = await completedQuery.get();
      let created = 0, skipped = 0, missingAmount = 0;
      for (const orderDoc of completed.docs) {
        const order = orderDoc.data();
        const acceptedQuotationId = String(order.acceptedQuotationId || "");
        const acceptedQuotation = acceptedQuotationId && !acceptedQuotationId.includes("/")
          ? await db.doc("quotations/" + acceptedQuotationId).get()
          : null;
        const quotedTotal = acceptedQuotation?.exists && acceptedQuotation.data()?.orderId === orderDoc.id
          ? money(acceptedQuotation.data()?.total)
          : 0;
        const gross = quotedTotal > 0 ? quotedTotal : orderGross(order);
        if (gross <= 0 || !order.customerUid || !order.providerUid) { missingAmount++; continue; }
        const entryRef = db.doc("financialEntries/" + orderDoc.id);
        const commission = Math.round((gross * rateBps / 10000) * 100) / 100;
        const net = Math.round((gross - commission) * 100) / 100;
        const wasCreated = await db.runTransaction(async tx => {
          const existing = await tx.get(entryRef);
          if (existing.exists) return false;
          tx.create(entryRef, {
            orderId: orderDoc.id, customerUid: String(order.customerUid), customerName: String(order.customerName || ""),
            providerUid: String(order.providerUid), providerName: String(order.providerName || ""),
            providerId: String(order.providerId || ""), description: String(order.serviceTitle || order.eventType || "خدمات مناسبة"),
            currency: "SAR", grossAmount: gross, commissionRateBps: rateBps,
            commissionAmount: commission, providerNetAmount: net,
            status: "recorded_demo", paymentStatus: "not_connected",
            createdAt: FieldValue.serverTimestamp(), createdBy: caller.uid, demoMode: true,
          });
          tx.set(db.doc("invoices/" + orderDoc.id), {
            invoiceNumber: "DEMO-" + orderDoc.id.slice(0, 10).toUpperCase(),
            orderId: orderDoc.id, customerUid: String(order.customerUid), customerName: String(order.customerName || ""),
            providerUid: String(order.providerUid), providerName: String(order.providerName || ""),
            currency: "SAR", grossAmount: gross, commissionAmount: commission, providerNetAmount: net,
            items: Array.isArray(order.items) ? order.items : [],
            status: "draft_demo", paymentStatus: "not_connected", taxStatus: "not_a_tax_invoice",
            notice: "مستند تجريبي داخلي، غير ضريبي وغير صالح للتحصيل أو إثبات السداد.",
            createdAt: FieldValue.serverTimestamp(), createdBy: caller.uid, demoMode: true,
          }, { merge: true });
          return true;
        });
        if (wasCreated) created++; else skipped++;
      }
      await db.collection("financeAuditLogs").add({
        actorUid: caller.uid, action: "finance.reconcile_completed", entity: "financialEntries",
        details: { created, skipped, missingAmount, commissionRateBps: rateBps, scanned: completed.size },
        createdAt: FieldValue.serverTimestamp(), demoMode: true,
      });
      const hasMore = completed.size === 100;
      await settingsRef.set({ reconcileCursor: hasMore ? completed.docs[completed.docs.length - 1].id : null, reconcileRateBps: hasMore ? rateBps : null, reconcileUpdatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return NextResponse.json({ ok: true, created, skipped, missingAmount, scanned: completed.size, hasMore });
    }

    if (body.action === "decide_payout") {
      const payoutId = String(body.payoutId || "");
      const decision = String(body.decision || "");
      if (!payoutId || payoutId.includes("/") || !["approved_demo", "rejected_demo"].includes(decision)) return NextResponse.json({ error: "بيانات قرار طلب السحب غير صالحة." }, { status: 400 });
      const ref = db.doc("payoutRequests/" + payoutId);
      const auditRef = db.collection("financeAuditLogs").doc();
      await db.runTransaction(async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists) throw new Error("PAYOUT_NOT_FOUND");
        if (snap.data()?.status !== "pending_demo") throw new Error("PAYOUT_ALREADY_DECIDED");
        tx.update(ref, { status: decision, reviewedAt: FieldValue.serverTimestamp(), reviewedBy: caller.uid, demoNotice: "قرار إداري تجريبي لا ينفذ تحويلاً مالياً." });
        tx.create(auditRef, {
          actorUid: caller.uid, action: "finance.payout_decision", entity: "payoutRequests",
          entityId: payoutId, details: { decision }, createdAt: FieldValue.serverTimestamp(), demoMode: true,
        });
      });
      return NextResponse.json({ ok: true, status: decision });
    }
    return NextResponse.json({ error: "الإجراء المالي غير معروف." }, { status: 400 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "PAYOUT_NOT_FOUND" ? 404 : code === "PAYOUT_ALREADY_DECIDED" ? 409 : code === "AUTH_REQUIRED" ? 401 : code === "ADMIN_REQUIRED" || code === "FINANCE_PERMISSION_REQUIRED" ? 403 : code.includes("not configured") ? 503 : 500;
    return NextResponse.json({ error: code === "PAYOUT_NOT_FOUND" ? "طلب السحب غير موجود." : code === "PAYOUT_ALREADY_DECIDED" ? "تمت معالجة طلب السحب مسبقاً." : code === "FINANCE_PERMISSION_REQUIRED" ? "لا تملك صلاحية إدارة الشؤون المالية." : "تعذر تنفيذ الإجراء المالي." }, { status });
  }
}
