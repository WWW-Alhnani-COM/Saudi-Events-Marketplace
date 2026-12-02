import { createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminServices } from "../../../lib/firebase/admin-server";

export const runtime = "nodejs";

const allowedTypes = new Set([
  "image/jpeg", "image/png", "image/webp",
  "video/mp4", "video/webm",
]);

export async function POST(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "").trim();
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });

    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    if (!publicKey || !privateKey) {
      return NextResponse.json({ error: "خدمة رفع الوسائط غير مهيأة على الخادم." }, { status: 503 });
    }

    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    const role = String(profile.data()?.role || "");
    if (!profile.exists || profile.data()?.active !== true
      || !["provider", "provider_pending"].includes(role)) {
      return NextResponse.json({ error: "رفع الوسائط متاح لمقدمي الخدمات المصرّح لهم فقط." }, { status: 403 });
    }

    // A role flag alone is not sufficient: confirm that this UID owns a provider record.
    const providerSnapshot = await db.collection("providers")
      .where("ownerUid", "==", caller.uid)
      .limit(1)
      .get();
    const applicationSnapshot = role === "provider_pending"
      ? await db.doc("providerApplications/" + caller.uid).get()
      : null;
    const ownsProviderRecord = !providerSnapshot.empty;
    const ownsPendingApplication = Boolean(applicationSnapshot?.exists
      && applicationSnapshot.data()?.ownerUid === caller.uid
      && applicationSnapshot.data()?.status === "pending");
    if (!ownsProviderRecord && !ownsPendingApplication) {
      return NextResponse.json({ error: "لم يتم العثور على ملف مقدم خدمة أو طلب انضمام مرتبط بهذا الحساب." }, { status: 403 });
    }

    const body = await request.json() as { mimeType?: string; fileSize?: number };
    const mimeType = String(body.mimeType || "");
    const fileSize = Number(body.fileSize);
    if (!allowedTypes.has(mimeType) || !Number.isFinite(fileSize) || fileSize <= 0 || fileSize > 50 * 1024 * 1024) {
      return NextResponse.json({ error: "نوع الملف أو حجمه غير مدعوم." }, { status: 400 });
    }

    const tokenId = randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 5 * 60;
    const signature = createHmac("sha1", privateKey).update(tokenId + expire).digest("hex");

    return NextResponse.json({
      token: tokenId,
      expire,
      signature,
      publicKey,
      folder: "/providers/" + caller.uid,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code.toLowerCase().includes("token") ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? "انتهت جلسة الدخول. سجّل الدخول مجدداً." : "تعذر تجهيز رفع الملف." }, { status });
  }
}
