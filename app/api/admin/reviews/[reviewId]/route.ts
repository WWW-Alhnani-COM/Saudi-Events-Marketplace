import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireAdmin } from "../../../../lib/firebase/admin-server";

export async function PATCH(request: Request, context: { params: Promise<{ reviewId: string }> }) {
  try {
    const { db, caller } = await requireAdmin(request);
    const { reviewId } = await context.params;
    if (!reviewId || reviewId.includes("/")) return NextResponse.json({ error: "معرّف التقييم غير صالح." }, { status: 400 });
    const body = await request.json() as { status?: string };
    const status = String(body.status || "");
    if (!["approved", "rejected"].includes(status)) return NextResponse.json({ error: "قرار المراجعة غير صالح." }, { status: 400 });
    const reviewRef = db.doc("reviews/" + reviewId);
    await db.runTransaction(async tx => {
      const reviewSnap = await tx.get(reviewRef);
      if (!reviewSnap.exists) throw new Error("REVIEW_NOT_FOUND");
      const review = reviewSnap.data()!;
      if (review.status !== "pending") throw new Error("REVIEW_ALREADY_MODERATED");
      const providerRef = review.providerId ? db.doc("providers/" + String(review.providerId)) : null;
      const serviceRef = review.serviceId ? db.doc("services/" + String(review.serviceId)) : null;
      const providerSnap = providerRef ? await tx.get(providerRef) : null;
      const serviceSnap = serviceRef ? await tx.get(serviceRef) : null;
      tx.update(reviewRef, { status, moderatedBy: caller.uid, moderatedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      if (status === "approved") {
        const rating = Number(review.rating);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error("INVALID_RATING");
        if (providerRef && providerSnap?.exists) {
          const sum = Number(providerSnap.data()?.ratingSum || 0) + rating;
          const count = Number(providerSnap.data()?.ratingCount || 0) + 1;
          tx.update(providerRef, { ratingSum: sum, ratingCount: count, rating: Number((sum / count).toFixed(2)), updatedAt: FieldValue.serverTimestamp() });
        }
        if (serviceRef && serviceSnap?.exists) {
          const sum = Number(serviceSnap.data()?.ratingSum || 0) + rating;
          const count = Number(serviceSnap.data()?.ratingCount || 0) + 1;
          tx.update(serviceRef, { ratingSum: sum, ratingCount: count, rating: Number((sum / count).toFixed(2)), updatedAt: FieldValue.serverTimestamp() });
        }
      }
      const noticeRef = db.collection("notifications").doc();
      tx.create(noticeRef, { recipientUid: String(review.customerUid), title: status === "approved" ? "تم اعتماد تقييمك" : "لم يتم اعتماد تقييمك", message: status === "approved" ? "تمت مراجعة تقييمك ونشره على المنصة." : "لم يجتز التقييم مراجعة الإدارة ولم يتم نشره.", type: "review_moderated", reviewId, isRead: false, createdAt: FieldValue.serverTimestamp() });
    });
    return NextResponse.json({ ok: true, status });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "AUTH_REQUIRED" ? 401 : code === "ADMIN_REQUIRED" ? 403 : code === "REVIEW_NOT_FOUND" ? 404 : code === "REVIEW_ALREADY_MODERATED" ? 409 : 500;
    const message = code === "REVIEW_NOT_FOUND" ? "التقييم غير موجود." : code === "REVIEW_ALREADY_MODERATED" ? "تمت مراجعة هذا التقييم مسبقاً." : "تعذر تحديث التقييم.";
    return NextResponse.json({ error: message }, { status });
  }
}
