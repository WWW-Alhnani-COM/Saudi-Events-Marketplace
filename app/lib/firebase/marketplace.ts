"use client";

import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import {
  addDoc, collection, doc, getDocs, query, serverTimestamp, where,
  type DocumentData,
} from "firebase/firestore";
import { firebaseAuth, firestore } from "./client";

function requireFirebase() {
  if (!firebaseAuth || !firestore) throw new Error("خدمة Firebase غير مهيأة. تحقق من متغيرات البيئة.");
  return { auth: firebaseAuth, db: firestore };
}

export async function registerProvider(input: {
  displayName: string; email: string; password: string; phone: string;
  businessName: string; commercialRegisterNumber?: string; city: string; accountType: "individual" | "business";
  categories: string[]; businessType: string; description: string;
}) {
  const { auth, db } = requireFirebase();
  const credential = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
  const user = credential.user;
  try {
    await updateProfile(user, { displayName: input.displayName.trim() });
    const application = doc(db, "providerApplications", user.uid);
    const profile = doc(db, "users", user.uid);
    const { writeBatch } = await import("firebase/firestore");
    const batch = writeBatch(db);
    batch.set(application, {
      ownerUid: user.uid, accountType: input.accountType,
      businessName: input.businessName.trim(), commercialRegisterNumber: input.commercialRegisterNumber?.trim() || "", displayName: input.displayName.trim(),
      email: user.email, phone: input.phone.trim(), city: input.city,
      categories: input.categories, businessType: input.businessType,
      description: input.description.trim(), documentStatus: "not_uploaded",
      status: "pending", createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    batch.set(profile, {
      uid: user.uid, displayName: input.displayName.trim(), email: user.email,
      phone: input.phone.trim(), city: input.city, role: "provider_pending",
      active: true, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return user;
  } catch (error) {
    // Keep the auth account for recovery if Firestore rules/configuration reject the batch.
    throw error;
  }
}

export async function createProviderService(input: {
  title: string; category: string; kind: string; city: string;
  description: string; pricingOptions: { label: string; unit: string; price: number }[];
}) {
  const { auth, db } = requireFirebase();
  const user = auth.currentUser;
  if (!user) throw new Error("يجب تسجيل الدخول أولاً.");
  const providers = await getDocs(query(collection(db, "providers"), where("ownerUid", "==", user.uid)));
  if (providers.empty) throw new Error("طلب الانضمام قيد المراجعة أو لم يتم اعتماد حساب مقدم الخدمة بعد.");
  const provider = providers.docs[0];
  const payload = {
    ownerUid: user.uid, providerId: provider.id, title: input.title.trim(),
    slug: input.title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, ""),
    categoryId: input.category, category: input.category, kind: input.kind,
    city: input.city, description: input.description.trim(),
    pricingOptions: input.pricingOptions, status: "pending", active: false,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  };
  return addDoc(collection(db, "services"), payload);
}

export async function getPublishedServices(): Promise<DocumentData[]> {
  const { db } = requireFirebase();
  const snapshot = await getDocs(query(
    collection(db, "services"),
    where("status", "==", "published"),
    where("active", "==", true),
  ));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}
