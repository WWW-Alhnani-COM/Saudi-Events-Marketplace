import { NextResponse } from "next/server";
import { getStorage } from "firebase-admin/storage";
import { requireAdmin } from "../../../../lib/firebase/admin-server";

export async function POST(request: Request) {
  try {
    const { app, db } = await requireAdmin(request);
    const body = await request.json() as { uid?: string; storagePath?: string };
    const uid = String(body.uid || "").trim();
    const storagePath = String(body.storagePath || "").trim();
    if (!uid || !storagePath || !storagePath.startsWith("provider-applications/" + uid + "/") || storagePath.includes("..")) {
      return NextResponse.json({ error: "مسار الوثيقة غير صالح." }, { status: 400 });
    }
    const [profile, provider] = await Promise.all([db.doc("providerApplications/" + uid).get(), db.doc("providers/" + uid).get()]);
    if (!profile.exists && !provider.exists) return NextResponse.json({ error: "ملف مقدم الخدمة غير موجود." }, { status: 404 });
    const bucketName = process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
    if (!bucketName) return NextResponse.json({ error: "لم يتم إعداد مخزن الوثائق." }, { status: 503 });
    const file = getStorage(app).bucket(bucketName).file(storagePath);
    const [exists] = await file.exists();
    if (!exists) return NextResponse.json({ error: "الوثيقة غير موجودة في مخزن الملفات." }, { status: 404 });
    const [url] = await file.getSignedUrl({ action: "read", expires: Date.now() + 5 * 60 * 1000 });
    return NextResponse.json({ url, expiresInSeconds: 300 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "AUTH_REQUIRED" ? 401 : code === "ADMIN_REQUIRED" ? 403 : code.includes("not configured") ? 503 : 400;
    const message = code === "AUTH_REQUIRED" ? "يلزم تسجيل الدخول." : code === "ADMIN_REQUIRED" ? "لا تملك صلاحية عرض وثائق التوثيق." : error instanceof Error ? error.message : "تعذر فتح الوثيقة.";
    return NextResponse.json({ error: message }, { status });
  }
}
