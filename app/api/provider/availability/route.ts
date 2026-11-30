import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../lib/firebase/admin-server";
import { isValidEventDate } from "../../../lib/booking-rules.mjs";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function validSlots(value: unknown): value is { start: string; end: string }[] {
  if (!Array.isArray(value) || value.length > 48 || value.some((slot) => !slot || typeof slot !== "object")) return false;
  const slots = value as { start?: unknown; end?: unknown }[];
  const normalized = slots.map((slot) => ({ start: String(slot.start || ""), end: String(slot.end || "") }));
  if (normalized.some((slot) => !TIME_PATTERN.test(slot.start) || !TIME_PATTERN.test(slot.end) || slot.start >= slot.end)) return false;
  normalized.sort((a, b) => a.start.localeCompare(b.start));
  return normalized.every((slot, index) => index === 0 || normalized[index - 1].end <= slot.start);
}

async function getProviderContext(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) throw new Error("AUTH_REQUIRED");
  const { auth, db } = getAdminServices();
  const caller = await auth.verifyIdToken(token);
  const user = await db.doc("users/" + caller.uid).get();
  if (!user.exists || user.data()?.role !== "provider" || user.data()?.active !== true) throw new Error("PROVIDER_ACCOUNT_REQUIRED");
  const providers = await db.collection("providers").where("ownerUid", "==", caller.uid).limit(1).get();
  const provider = providers.docs[0];
  if (!provider || provider.data().status !== "approved" || provider.data().active !== true || provider.data().verificationStatus !== "verified" || provider.data().isVerified !== true) throw new Error("PROVIDER_NOT_VERIFIED");
  return { db, uid: caller.uid, providerId: provider.id };
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const providerId = String(url.searchParams.get("providerId") || "").trim();
    const date = String(url.searchParams.get("date") || "").trim();
    if (!providerId || providerId.includes("/") || !isValidEventDate(date)) return NextResponse.json({ error: "حدد مقدم الخدمة والتاريخ بصيغة صحيحة." }, { status: 400 });
    const { db } = getAdminServices();
    const snapshot = await db.collection("providerAvailability").doc(providerId + "_" + date).get();
    if (!snapshot.exists) return NextResponse.json({ providerId, date, isAvailable: false, timeSlots: [], configured: false });
    const data = snapshot.data()!;
    return NextResponse.json({ providerId, date, isAvailable: data.isAvailable === true, timeSlots: Array.isArray(data.timeSlots) ? data.timeSlots : [], configured: true });
  } catch {
    return NextResponse.json({ error: "تعذر جلب أوقات التوافر حالياً." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { db, uid, providerId } = await getProviderContext(request);
    const body = await request.json() as { date?: string; isAvailable?: boolean; timeSlots?: unknown; note?: string };
    const date = String(body.date || "").trim();
    const isAvailable = body.isAvailable === true;
    const note = String(body.note || "").trim();
    if (!isValidEventDate(date) || typeof body.isAvailable !== "boolean" || !validSlots(body.timeSlots) || (isAvailable && (body.timeSlots as unknown[]).length === 0) || note.length > 300) {
      return NextResponse.json({ error: "تحقق من التاريخ وحالة التوافر والفترات الزمنية." }, { status: 400 });
    }
    const ref = db.collection("providerAvailability").doc(providerId + "_" + date);
    await ref.set({
      providerId, ownerUid: uid, date, isAvailable, timeSlots: body.timeSlots,
      note, updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return NextResponse.json({ ok: true, providerId, date });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "AUTH_REQUIRED" ? 401 : code === "PROVIDER_ACCOUNT_REQUIRED" || code === "PROVIDER_NOT_VERIFIED" ? 403 : 500;
    const message = code === "AUTH_REQUIRED" ? "سجّل الدخول للمتابعة." : code === "PROVIDER_ACCOUNT_REQUIRED" ? "هذه الوظيفة لمقدم الخدمة فقط." : code === "PROVIDER_NOT_VERIFIED" ? "يجب توثيق حساب مقدم الخدمة أولاً." : "تعذر حفظ أوقات التوافر.";
    return NextResponse.json({ error: message }, { status });
  }
}
