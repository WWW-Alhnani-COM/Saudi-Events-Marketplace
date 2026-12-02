"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ConversationInbox } from "../../components/conversation-inbox";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { onAuthStateChanged, sendPasswordResetEmail, signOut, updateProfile } from "firebase/auth";
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, orderBy,
  query, serverTimestamp, updateDoc, where,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { firebaseAuth, firestore, firebaseStorage } from "../../lib/firebase/client";
import { getPublishedServices } from "../../lib/firebase/marketplace";
import { eventTaxonomy, serviceTaxonomy } from "../../lib/marketplace-taxonomy";
import { DemoIntegrationNotice } from "../../components/demo-integration-notice";

type Row = { id: string; status?: string; createdAt?: unknown; [key: string]: unknown };
type Profile = { displayName: string; email: string; phone: string; city: string };
type DiscoveryService = { id: string; slug: string; title: string; providerId: string; provider: string; city: string; category: string; categoryId: string; subcategory: string; subcategoryId: string; eventTypes: string[]; price: number; rating: number; featured: boolean; popularityCount: number; imageUrl: string; videoUrl: string };
type PublicProviderProfile = { id: string; providerId: string; isPublic: boolean; businessName: string; logoUrl?: string; description?: string; city?: string; categories?: string[]; serviceAreas?: string[] };
function CustomerSectionIcon({name}:{name:string}) {
 const paths:Record<string,ReactNode>={
 overview:<><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,
 services:<><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5M8 10.8h5.6M10.8 8v5.6"/></>,
 providers:<><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2.2"/><path d="M5.5 17c.7-2.2 2-3.3 3.5-3.3s2.8 1.1 3.5 3.3M15 9h3M15 13h3"/></>,
 orders:<><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></>,
 messages:<><path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.5 9.5 0 0 1-4-.9L3 21l1.5-4A8.3 8.3 0 0 1 3 12c0-4.7 4-8.5 9-8.5s9 3.3 9 8Z"/><path d="M8 12h8M8 15h5"/></>,
 cart:<><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 1.9-1.4L21 8H6"/><circle cx="10" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></>,
 favorites:<><path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.6Z"/></>,
 notifications:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
 support:<><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.5 1.5c-1.2 1.1-2 1.5-2 3M12 17h.01"/></>,
 payments:<><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 14h2"/></>,
 settings:<><circle cx="12" cy="12" r="3"/><path d="m19 13 2 1-2 4-2-1-2 1-1 2h-4l-1-2-2-1-2 1-2-4 2-1v-2l-2-1 2-4 2 1 2-1 1-2h4l1 2 2 1 2-1 2 4-2 1z"/></>,
 more:<><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>
 };
 return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.more}</svg>;
}

const nav = [
  ["overview", "الرئيسية", "⌂"], ["services", "الخدمات", "⌕"], ["providers", "مقدمو الخدمات", "✦"], ["orders", "طلباتي", "▤"], ["messages", "المحادثات", "✉"],
  ["cart", "السلة", "🛒"], ["favorites", "المفضلة", "♡"],
  ["notifications", "الإشعارات", "♢"], ["support", "الدعم", "؟"],
  ["payments", "المدفوعات والفواتير", "ر.س"], ["settings", "حسابي", "⚙"],
 ] as const;

const customerMoreGroups = [
  { title: "اكتشاف الخدمات", description: "ابحث عن الخدمات ومقدميها", keys: ["services", "providers"] },
  { title: "إدارة المناسبة", description: "تابع طلباتك وخياراتك المحفوظة", keys: ["overview", "orders", "cart", "favorites"] },
  { title: "التواصل والمتابعة", description: "تابع الرسائل وتحديثات الحساب واطلب المساعدة", keys: ["messages", "notifications", "support"] },
  { title: "الحساب والمدفوعات", description: "إدارة بياناتك ومراجعة الحالة المالية التجريبية", keys: ["payments", "settings"] },
] as const;

function dateLabel(value: unknown) {
  if (!value || typeof value !== "object" || !("toDate" in value)) return "—";
  try { return (value as { toDate: () => Date }).toDate().toLocaleDateString("ar-SA"); }
  catch { return "—"; }
}
const eventFilterAliases: Record<string, string> = { "الزواج والخطوبة": "weddings", "حفلات التخرج": "graduation", "أعياد الميلاد": "birthdays", "المؤتمرات والمعارض": "conferences" };
function statusLabel(value: unknown) {
  const labels: Record<string, string> = {
    new: "طلب جديد", pending: "قيد المراجعة", accepted: "مقبول",
    confirmed: "مؤكد", in_progress: "قيد التنفيذ", completed: "مكتمل",
    cancelled: "ملغي", rejected: "مرفوض", sent: "عرض سعر مرسل", revision_requested: "بانتظار تعديل عرض السعر",
  };
  const key = String(value || "new");
  return labels[key] || key;
}

function CustomerDashboardContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [uid, setUid] = useState("");
  const [profile, setProfile] = useState<Profile>({ displayName: "العميل", email: "", phone: "", city: "" });
  const [orders, setOrders] = useState<Row[]>([]);
  const [quotations, setQuotations] = useState<Row[]>([]);
  const [notices, setNotices] = useState<Row[]>([]);
  const [favorites, setFavorites] = useState<Row[]>([]);
  const [cart, setCart] = useState<Row[]>([]);
  const [checkoutCustomerName, setCheckoutCustomerName] = useState("");
  const [checkoutDate, setCheckoutDate] = useState("");
  const [checkoutTime, setCheckoutTime] = useState("");
  const [checkoutCity, setCheckoutCity] = useState("");
  const [checkoutVenue, setCheckoutVenue] = useState("");
  const [checkoutGuests, setCheckoutGuests] = useState("1");
  const [checkoutNotes, setCheckoutNotes] = useState("");
  const [tickets, setTickets] = useState<Row[]>([]);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("مشكلة في طلب");
  const [description, setDescription] = useState("");
  const [conversationId, setConversationId] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [discoveryServices, setDiscoveryServices] = useState<DiscoveryService[]>([]);
  const [providerProfiles, setProviderProfiles] = useState<PublicProviderProfile[]>([]);
  const [marketplaceCategories, setMarketplaceCategories] = useState<{id:string;name:string;type?:string;parentId?:string|null;level?:string;active?:boolean}[]>([]);
  const [publishedOffers, setPublishedOffers] = useState<Row[]>([]);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [discoveryLoading, setDiscoveryLoading] = useState(true);
  const [servicesDiscoveryError, setServicesDiscoveryError] = useState("");
  const [providersDiscoveryError, setProvidersDiscoveryError] = useState("");
  const requestedSection = searchParams.get("section") || "";
  const active = pathname.endsWith("/services") ? "services"
    : pathname.endsWith("/providers") ? "providers"
    : requestedSection === "more" ? "more"
    : nav.some(([key]) => key === requestedSection) ? requestedSection : "overview";
  const providerFilter = pathname.endsWith("/services") ? searchParams.get("provider") || "" : "";
  const categoryFilter = pathname.endsWith("/services") ? searchParams.get("category") || "" : "";
  const subcategoryFilter = pathname.endsWith("/services") ? searchParams.get("subcategory") || "" : "";
  const cityFilter = pathname.endsWith("/services") ? searchParams.get("city") || "" : "";
  const eventFilter = pathname.endsWith("/services") ? searchParams.get("event") || "" : "";
  const minPriceFilter = pathname.endsWith("/services") ? Number(searchParams.get("minPrice") || 0) : 0;
  const maxPriceFilter = pathname.endsWith("/services") ? Number(searchParams.get("maxPrice") || 0) : 0;
  const ratingFilter = pathname.endsWith("/services") ? Number(searchParams.get("rating") || 0) : 0;
  const searchFilter = pathname.endsWith("/services") ? (searchParams.get("q") || "").trim().toLowerCase() : "";

  const visibleDiscoveryServices = discoveryServices.filter((service) =>
    (!providerFilter || service.provider === providerFilter) &&
    (!categoryFilter || service.categoryId === categoryFilter || service.category === categoryFilter || service.categoryId === "service-"+categoryFilter) &&
    (!subcategoryFilter || service.subcategoryId === subcategoryFilter || service.subcategoryId === "service-"+subcategoryFilter) &&
    (!cityFilter || service.city === cityFilter) && (!eventFilter || service.eventTypes.includes(eventFilter) || service.eventTypes.includes(eventFilterAliases[eventFilter] || "")) &&
    (!minPriceFilter || service.price >= minPriceFilter) && (!maxPriceFilter || service.price <= maxPriceFilter) &&
    (!ratingFilter || service.rating >= ratingFilter) &&
    (!searchFilter || (service.title+" "+service.provider+" "+service.category+" "+service.subcategory).toLowerCase().includes(searchFilter))
  );

  function navigateCustomerSection(key: string) {
    if (key === "payments") router.push("/account/payments");
    else if (key === "services") router.push("/account/dashboard/services");
    else if (key === "providers") router.push("/account/dashboard/providers");
    else router.push(`/account/dashboard?section=${encodeURIComponent(key)}`);
  }

  async function openCustomerConversation(order: Row) {
    const user = firebaseAuth?.currentUser;
    if (!user) { setMessage("سجّل الدخول للمتابعة."); return; }
    setBusy(true); setMessage("");
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/conversations", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ orderId: order.id }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "تعذر فتح المحادثة.");
      router.push("/messages/" + encodeURIComponent(order.id));
    } catch (failure) { setMessage(failure instanceof Error ? failure.message : "تعذر فتح المحادثة."); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    if (!firebaseAuth || !firestore) { router.replace("/account"); return; }
    const auth = firebaseAuth;
    const db = firestore;
    return onAuthStateChanged(auth, async (user) => {
      if (!user) { router.replace("/account"); return; }
      try {
        const profileSnap = await getDoc(doc(db, "users", user.uid));
        if (!profileSnap.exists() || profileSnap.data().role !== "customer" || profileSnap.data().active !== true) {
          await signOut(auth); router.replace("/account"); return;
        }
        const data = profileSnap.data();
        setUid(user.uid);
        setProfile({
          displayName: String(data.displayName || user.displayName || "العميل"),
          email: String(data.email || user.email || ""),
          phone: String(data.phone || ""), city: String(data.city || ""),
        });
        setLoading(false);
      } catch {
        setMessage("تعذر التحقق من بيانات الحساب. تحقق من اتصال الخدمة وإعدادات قاعدة البيانات.");
        setLoading(false);
      }
    });
  }, [router]);

  useEffect(() => {
    if (!firestore) return;
    const stopCategories = onSnapshot(collection(firestore, "categories"), snapshot => setMarketplaceCategories(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as {id:string;name:string;type?:string;parentId?:string|null;level?:string;active?:boolean})).filter(x => x.active !== false)));
    const stopOffers = onSnapshot(query(collection(firestore, "banners"), where("status", "==", "published")), snapshot => setPublishedOffers(snapshot.docs.map(d => ({id:d.id,...d.data()} as Row)).filter(x => x.status === "published" && (x.placement === "home" || !x.placement))));
    return () => { stopCategories(); stopOffers(); };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadDiscovery() {
      const [servicesResult, profilesResult] = await Promise.allSettled([
        getPublishedServices(),
        fetch("/api/marketplace/providers", { cache: "no-store" }).then(async response => {
          const payload = await response.json().catch(() => ({})) as { providers?: PublicProviderProfile[]; error?: string };
          if (!response.ok) throw new Error(payload.error || "تعذر تحميل مقدمي الخدمات.");
          return Array.isArray(payload.providers) ? payload.providers : [];
        }),
      ]);
      if (!active) return;
      if (servicesResult.status === "fulfilled") {
        const mapped = servicesResult.value.map((row) => {
          const pricing = Array.isArray(row.pricingOptions) ? row.pricingOptions : [];
          const first = pricing[0] || {};
          const media = Array.isArray(row.media) ? row.media as Array<{url?:string;mediaType?:string}> : [];
          return {
            id: String(row.id || ""), slug: String(row.slug || row.id || ""), title: String(row.title || "خدمة مناسبات"),
            providerId: String(row.providerId || ""), provider: String(row.providerName || "مقدم خدمة معتمد"),
            city: String(row.city || ""), category: String(row.category || row.categoryId || ""),
            categoryId: String(row.categoryId || ""), subcategory: String(row.subcategory || ""),
            subcategoryId: String(row.subcategoryId || ""), eventTypes: Array.isArray(row.eventTypes) ? row.eventTypes.map(String) : [],
            price: Number(first.price || 0), rating: Number(row.rating || 0), featured: row.featured === true,
            popularityCount: Number(row.popularityCount || 0),
            imageUrl: String(media.find(item => item.mediaType !== "video")?.url || row.imageUrl || ""),
            videoUrl: String(media.find(item => item.mediaType === "video")?.url || ""),
          };
        }).filter(item => item.title && item.slug);
        setDiscoveryServices(mapped);
        setServicesDiscoveryError("");
      } else {
        setDiscoveryServices([]);
        setServicesDiscoveryError(servicesResult.reason instanceof Error ? servicesResult.reason.message : "تعذر تحميل الخدمات المنشورة.");
      }
      if (profilesResult.status === "fulfilled") {
        const profiles = profilesResult.value.filter(item => item.isPublic === true && item.providerId && item.businessName);
        setProviderProfiles(profiles);
        setProvidersDiscoveryError("");
      } else {
        setProviderProfiles([]);
        setProvidersDiscoveryError(profilesResult.reason instanceof Error ? profilesResult.reason.message : "تعذر تحميل مقدمي الخدمات.");
      }
      setDiscoveryLoading(false);
    }
    void loadDiscovery();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!uid || !firestore) return;
    const db = firestore;
    const stops = [
      onSnapshot(query(collection(db, "orders"), where("customerUid", "==", uid), orderBy("createdAt", "desc")),
        s => setOrders(s.docs.map(d => ({ id: d.id, ...d.data() } as Row))), () => setMessage("تعذر تحميل الطلبات. تحقق من إعدادات قاعدة البيانات.")),
      onSnapshot(query(collection(db, "quotations"), where("customerUid", "==", uid), orderBy("createdAt", "desc")), s => setQuotations(s.docs.map(d => ({ id: d.id, ...d.data() } as Row))), () => setMessage("تعذر تحميل عروض الأسعار.")),
      onSnapshot(query(collection(db, "notifications"), where("recipientUid", "==", uid), orderBy("createdAt", "desc")),
        s => setNotices(s.docs.map(d => ({ id: d.id, ...d.data() } as Row))), () => setMessage("تعذر تحميل الإشعارات.")),
      onSnapshot(query(collection(db, "customerFavorites"), where("ownerUid", "==", uid), orderBy("createdAt", "desc")),
        s => setFavorites(s.docs.map(d => ({ id: d.id, ...d.data() } as Row))), () => setMessage("تعذر تحميل المفضلة.")),
      onSnapshot(query(collection(db, "customerCart"), where("ownerUid", "==", uid), orderBy("createdAt", "desc")),
        s => setCart(s.docs.map(d => ({ id: d.id, ...d.data() } as Row))), () => setMessage("تعذر تحميل السلة.")),
      onSnapshot(query(collection(db, "supportTickets"), where("ownerUid", "==", uid), orderBy("createdAt", "desc")),
        s => setTickets(s.docs.map(d => ({ id: d.id, ...d.data() } as Row))), () => setMessage("تعذر تحميل طلبات الدعم.")),
    ];
    return () => stops.forEach(stop => stop());
  }, [uid]);

  // Migrate the customer's existing browser-saved lists into their account once, without deleting local data.
  useEffect(() => {
    if (!uid || !firestore) return;
    let cancelled = false;
    async function migrateLocalLists() {
      try {
        const localFavorites = JSON.parse(localStorage.getItem("se-favorites") || "[]");
        const localCart = JSON.parse(localStorage.getItem("se-cart") || "[]");
        const [favoriteSnap, cartSnap] = await Promise.all([
          import("firebase/firestore").then(({ getDocs }) => getDocs(query(collection(firestore!, "customerFavorites"), where("ownerUid", "==", uid)))),
          import("firebase/firestore").then(({ getDocs }) => getDocs(query(collection(firestore!, "customerCart"), where("ownerUid", "==", uid)))),
        ]);
        if (cancelled) return;
        const existingFavorites = new Set(favoriteSnap.docs.map(d => String(d.data().serviceSlug)));
        const existingCart = new Set(cartSnap.docs.map(d => String(d.data().serviceSlug)));
        const writes: Promise<unknown>[] = [];
        if (Array.isArray(localFavorites)) for (const slug of localFavorites) {
          if (typeof slug === "string" && slug && !existingFavorites.has(slug)) {
            writes.push(addDoc(collection(firestore!, "customerFavorites"), { ownerUid: uid, serviceSlug: slug, createdAt: serverTimestamp() }));
          }
        }
        if (Array.isArray(localCart)) for (const slug of localCart) {
          if (typeof slug === "string" && slug && !existingCart.has(slug)) {
            writes.push(addDoc(collection(firestore!, "customerCart"), { ownerUid: uid, serviceSlug: slug, createdAt: serverTimestamp() }));
          }
        }
        await Promise.all(writes);
      } catch { setMessage("تعذر نقل العناصر المحفوظة سابقاً إلى حسابك. يمكنك المحاولة لاحقاً."); }
    }
    void migrateLocalLists();
    return () => { cancelled = true; };
  }, [uid]);

  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!firebaseAuth?.currentUser || !firestore || !uid) return;
    setBusy(true); setMessage("");
    try {
      await updateDoc(doc(firestore, "users", uid), {
        displayName: profile.displayName.trim(), phone: profile.phone.trim(),
        city: profile.city.trim(), updatedAt: serverTimestamp(),
      });
      await updateProfile(firebaseAuth.currentUser, { displayName: profile.displayName.trim() });
      setMessage("تم تحديث بيانات حسابك.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر تحديث الحساب."); }
    finally { setBusy(false); }
  }

  async function markNotificationRead(item: Row) {
    if (!firestore || item.isRead === true) return;
    const user = firebaseAuth?.currentUser;
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/notifications/" + encodeURIComponent(item.id) + "/read", { method: "POST", headers: { Authorization: "Bearer " + token } });
      if (!response.ok) throw new Error("تعذر تحديث حالة الإشعار.");
    }
    catch { setMessage("تعذر تحديث حالة الإشعار."); }
  }

  async function respondQuotation(item: Row, status: "accepted" | "rejected" | "revision_requested") {
    const user = firebaseAuth?.currentUser;
    if (!user) { setMessage("سجّل الدخول للمتابعة."); return; }
    const customerNotes = status === "revision_requested" ? window.prompt("اكتب التعديل المطلوب على عرض السعر:", "")?.trim() : "";
    if (status === "revision_requested" && !customerNotes) return;
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/quotations/" + encodeURIComponent(item.id) + "/response", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ status, ...(customerNotes ? { customerNotes } : {}) }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "تعذر تحديث عرض السعر.");
      setMessage(status === "accepted" ? "تم قبول عرض السعر وتأكيد الطلب داخلياً وحجز الموعد. لا توجد عملية دفع إلكتروني أو تحصيل أموال." : status === "rejected" ? "تم رفض عرض السعر." : "تم إرسال طلب تعديل العرض إلى مقدم الخدمة.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر تحديث عرض السعر."); }
  }

  async function openOrderConversation(order: Row) {
    const user = firebaseAuth?.currentUser;
    if (!user || typeof order.providerUid !== "string" || !order.providerUid) { setMessage("لا تتوفر بيانات مقدم الخدمة لهذا الطلب."); return; }
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/conversations", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ orderId: order.id }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "تعذر فتح المحادثة.");
      router.push("/messages/" + order.id);
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر فتح المحادثة."); }
  }

  async function cancelOrder(order: Row) {
    const user = firebaseAuth?.currentUser;
    if (!user || !["new", "pending"].includes(String(order.status || "new"))) return;
    const confirmed = window.confirm("هل تريد إلغاء هذا الطلب؟");
    if (!confirmed) return;
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/orders/" + encodeURIComponent(order.id) + "/status", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ status: "cancelled" }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "تعذر إلغاء الطلب.");
      setMessage("تم إلغاء الطلب وتحرير الموعد.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر إلغاء الطلب. قد يكون مقدم الخدمة بدأ التنفيذ.");
    }
  }

  async function removeSavedItem(collectionName: "customerFavorites" | "customerCart", id: string) {
    if (!firestore) return;
    try { await deleteDoc(doc(firestore, collectionName, id)); }
    catch { setMessage("تعذر حذف العنصر. تحقق من صلاحيات قاعدة البيانات."); }
  }

  async function checkoutCart() {
    const user = firebaseAuth?.currentUser;
    if (!user || !cart.length) return;
    if (!checkoutCustomerName.trim() || !checkoutDate || !checkoutTime || !checkoutCity.trim()) {
      setMessage("أدخل اسم العميل وحدد تاريخ المناسبة ووقتها ومدينتها قبل إرسال الطلب.");
      return;
    }
    setBusy(true); setMessage("");
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/orders/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ customerName: checkoutCustomerName.trim(), eventDate: checkoutDate, eventTime: checkoutTime, city: checkoutCity.trim(), venue: checkoutVenue.trim(), guestCount: Number(checkoutGuests), notes: checkoutNotes.trim() }),
      });
      const result = await response.json() as { error?: string; orders?: { orderId: string }[]; providerCount?: number };
      if (!response.ok) throw new Error(result.error || "تعذر إرسال الطلب.");
      setMessage("تم إنشاء " + String(result.orders?.length || 0) + " طلب/طلبات وتقسيمها حسب مقدم الخدمة. لا توجد عملية دفع إلكتروني ضمن هذه المرحلة.");
      setCheckoutCustomerName(""); setCheckoutVenue(""); setCheckoutNotes(""); setCheckoutDate(""); setCheckoutTime(""); setCheckoutGuests("1");
      navigateCustomerSection("orders");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر إرسال طلبات السلة.");
    } finally { setBusy(false); }
  }

  async function submitSupport(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!firestore || !uid) return;
    setBusy(true); setMessage("");
    try {
      let attachmentUrl: string | null = null;
      if (attachment) {
        if (!firebaseStorage) throw new Error("رفع المرفقات غير مهيأ في خدمة الملفات.");
        if (attachment.size > 5 * 1024 * 1024) throw new Error("حجم الصورة يجب ألا يتجاوز 5 ميجابايت.");
        if (!attachment.type.startsWith("image/")) throw new Error("المرفق يجب أن يكون صورة.");
        const safeName = attachment.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const fileRef = ref(firebaseStorage, "support-attachments/" + uid + "/" + Date.now() + "-" + safeName);
        await uploadBytes(fileRef, attachment, { contentType: attachment.type });
        attachmentUrl = await getDownloadURL(fileRef);
      }
      await addDoc(collection(firestore, "supportTickets"), {
        ownerUid: uid, ownerRole: "customer", subject: subject.trim(), category,
        description: description.trim(), conversationId: conversationId.trim() || null,
        attachmentUrl, status: "new", createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      setSubject(""); setDescription(""); setConversationId(""); setAttachment(null);
      setMessage("تم إرسال طلب الدعم وإضافته إلى سجل بلاغاتك.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر إرسال الطلب."); }
    finally { setBusy(false); }
  }

  async function logout() {
    if (firebaseAuth) await signOut(firebaseAuth);
    router.replace("/account");
  }

  const unread = notices.filter(n => n.isRead !== true).length;
  const latest = useMemo(() => orders.slice(0, 4), [orders]);
  const activeOrders = orders.filter(o => !["completed", "cancelled", "rejected"].includes(String(o.status)));
  const discoveryProviders = useMemo(() => {
    type ProviderCard = { id: string; name: string; city: string; count: number; featured: boolean; logoUrl: string; description: string; categories: string[] };
    const grouped = new Map<string, ProviderCard>();
    providerProfiles.forEach(profile => grouped.set(profile.providerId || profile.id, {
      id: profile.providerId || profile.id, name: profile.businessName, city: profile.city || "",
      count: 0, featured: false, logoUrl: profile.logoUrl || "", description: profile.description || "",
      categories: profile.categories || [],
    }));
    discoveryServices.forEach(service => {
      const current = grouped.get(service.providerId);
      if (!current) return;
      current.count += 1;
      current.featured = current.featured || service.featured;
      if (!current.city && service.city) current.city = service.city;
    });
    return Array.from(grouped.values());
  }, [discoveryServices, providerProfiles]);
  const navButtons = nav.map(([key, label, icon]) => (
    <button key={key} type="button" className={active === key ? "active" : ""} onClick={() => navigateCustomerSection(key)} aria-current={active === key ? "page" : undefined}>
      <span aria-hidden="true">{icon}</span>{label}
      {key === "orders" && <i>{orders.length}</i>}
      {key === "notifications" && unread > 0 && <i>{unread}</i>}
    </button>
  ));

  return <main className="customer-workspace" dir="rtl">
    <aside className="customer-sidebar">
      <Link href="/" className="brand"><span className="brand-mark">✳</span><span>SAUDI EVENTS</span></Link>
      <div className="customer-profile"><span className="customer-avatar">{profile.displayName.slice(0, 1) || "ع"}</span><div><b>{profile.displayName}</b><small>حساب العميل</small></div></div>
      <nav aria-label="قائمة حساب العميل">{navButtons}</nav>
      <div className="customer-sidebar-foot"><button className="customer-logout" onClick={logout}>تسجيل الخروج</button></div>
    </aside>
    <section className="customer-main">
      <header className="customer-topbar">
        <div><small>SAUDI EVENTS / مساحة العميل</small><h1>{active === "overview" ? "مرحباً، " + profile.displayName : active === "more" ? "المزيد" : nav.find(item => item[0] === active)?.[1]}</h1></div>
        <div className="customer-top-actions"><span className="customer-secure-label">حسابك الشخصي</span><button className="customer-messages-shortcut" type="button" onClick={() => router.push("/account/dashboard?section=messages")} aria-label="فتح المحادثات" title="المحادثات"><CustomerSectionIcon name="messages"/></button><button className="customer-favorites-shortcut" type="button" onClick={() => router.push("/account/dashboard?section=favorites")} aria-label="فتح المفضلة" title="المفضلة"><CustomerSectionIcon name="favorites"/>{favorites.length > 0 && <i>{favorites.length}</i>}</button><button className="customer-notifications" type="button" onClick={() => router.push("/account/dashboard?section=notifications")} aria-label="فتح الإشعارات" title="الإشعارات"><CustomerSectionIcon name="notifications"/>{unread > 0 && <i>{unread}</i>}</button></div>
      </header>
      <div className="customer-content">
        {loading ? <section className="customer-panel customer-loading"><span className="customer-spinner" /> جارٍ تحميل مساحة العميل والتحقق من الحساب...</section> : <>
          {active === "overview" && <>
            <section className="customer-welcome"><div><span className="customer-kicker">مساحتك الخاصة لتنظيم مناسبتك</span><h2>كل تفاصيل مناسبتك، في مكان واحد.</h2><p>تابع طلباتك، راجع عروض مقدمي الخدمات، واحتفظ بخياراتك المفضلة بسهولة.</p></div><Link href="/account/dashboard/services">استكشف الخدمات <span>←</span></Link></section>
            <form className="marketplace-filter-form marketplace-filter-form-simple" action="/account/dashboard/services" method="get">
              <label>ابحث عن خدمة<input name="q" defaultValue={searchParams.get("q")||""} placeholder="مثال: تصوير، ضيافة، قاعات"/></label>
              <label>التصنيف الرئيسي<select name="category" defaultValue={categoryFilter}><option value="">كل الخدمات</option>{(marketplaceCategories.some(x=>x.type==="service")?marketplaceCategories.filter(x=>x.type==="service"&&(x.level==="category"||!x.parentId)):serviceTaxonomy).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
              <label>المدينة<select name="city" defaultValue={cityFilter}><option value="">كل المدن</option>{["الرياض","جدة","مكة المكرمة","المدينة المنورة","الدمام","الخبر","الطائف","أبها","تبوك","بريدة","حائل","جازان"].map(x=><option key={x}>{x}</option>)}</select></label>
              <button type="submit">عرض النتائج</button>
              <details className="marketplace-advanced-filters">
                <summary>تصفية متقدمة</summary>
                <div className="marketplace-advanced-grid">
                  <label>التخصص الفرعي<select name="subcategory" defaultValue={subcategoryFilter}><option value="">كل التخصصات</option>{(marketplaceCategories.some(x=>x.type==="service")?marketplaceCategories.filter(x=>x.type==="service"&&x.parentId):serviceTaxonomy.flatMap(x=>x.children)).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
                  <label>نوع المناسبة<select name="event" defaultValue={eventFilter}><option value="">كل المناسبات</option>{(marketplaceCategories.some(x=>x.type==="event")?marketplaceCategories.filter(x=>x.type==="event"):eventTaxonomy).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
                  <label>أقل سعر<input name="minPrice" type="number" min="0" defaultValue={minPriceFilter||""}/></label>
                  <label>أعلى سعر<input name="maxPrice" type="number" min="0" defaultValue={maxPriceFilter||""}/></label>
                  <label>التقييم<select name="rating" defaultValue={ratingFilter||""}><option value="">كل التقييمات</option><option value="4">4 نجوم فأعلى</option><option value="4.5">4.5 فأعلى</option></select></label>
                </div>
              </details>
            </form><section className="customer-panel customer-discovery-panel"><div className="customer-panel-head"><div><span className="customer-kicker">سوق متكامل للمناسبات</span><h2>تصفح الخدمات حسب التصنيف</h2><p>اختر المجال ثم انتقل إلى التخصصات المتاحة.</p></div><div><button type="button" onClick={()=>setShowAllCategories(value=>!value)}>{showAllCategories?"عرض عدد أقل":"عرض جميع التصنيفات والمناسبات"}</button> <Link href="/account/dashboard/services">استكشف الخدمات ←</Link></div></div><div className="customer-category-shortcuts">{(marketplaceCategories.some(x=>x.type==="service")?marketplaceCategories.filter(x=>x.type==="service"&&(x.level==="category"||!x.parentId)):serviceTaxonomy).slice(0,showAllCategories?24:8).map((x,index)=><Link className="customer-category-card" key={x.id} href={"/account/dashboard/services?category="+encodeURIComponent(x.id)}><span className="customer-discovery-mark" aria-hidden="true"><CustomerSectionIcon name="services"/></span><span className="customer-discovery-copy"><strong>{x.name}</strong><small>استكشف الخدمات والتخصصات</small></span><span className="customer-discovery-arrow" aria-hidden="true">←</span></Link>)}</div></section><section className="customer-panel customer-discovery-panel customer-event-panel"><div className="customer-panel-head"><div><span className="customer-kicker">خطط حسب نوع المناسبة</span><h2>التصفح حسب المناسبة</h2><p>اختر نوع مناسبتك لعرض الخدمات الملائمة لها.</p></div><Link href="/account/dashboard/services">جميع الخدمات ←</Link></div><div className="customer-event-shortcuts">{(marketplaceCategories.some(x=>x.type==="event")?marketplaceCategories.filter(x=>x.type==="event"):eventTaxonomy).slice(0,showAllCategories?24:8).map(x=><Link className="customer-event-card" key={x.id} href={"/account/dashboard/services?event="+encodeURIComponent(x.id)}><span className="customer-event-mark" aria-hidden="true"><CustomerSectionIcon name="overview"/></span><strong>{x.name}</strong><small>تصفح الخدمات لهذه المناسبة</small><span className="customer-discovery-arrow" aria-hidden="true">←</span></Link>)}</div></section>
            <div className="customer-stats">
              <article><span className="customer-stat-icon">▤</span><small>إجمالي الطلبات</small><b>{orders.length}</b><em>جميع طلباتك المسجلة</em></article>
              <article><span className="customer-stat-icon">◷</span><small>طلبات قيد المتابعة</small><b>{activeOrders.length}</b><em>بانتظار الإجراء أو التنفيذ</em></article>
              <article><span className="customer-stat-icon">♡</span><small>المفضلة</small><b>{favorites.length}</b><em>خدمات محفوظة بحسابك</em></article>
              <article><span className="customer-stat-icon">♢</span><small>إشعارات جديدة</small><b>{unread}</b><em>تحديثات حسابك وطلباتك</em></article>
            </div>
            <section className="customer-panel"><div className="customer-panel-head"><div><span className="customer-kicker">آخر التحديثات</span><h2>أحدث الطلبات</h2></div><button onClick={() => router.push("/account/dashboard?section=orders")}>عرض جميع الطلبات ←</button></div>
              {latest.length ? latest.map(o => <div className="customer-row" key={o.id}><div><b>{String(o.eventType || o.serviceTitle || "طلب مناسبة")}</b><small>رقم الطلب: {o.id} · {dateLabel(o.createdAt)}</small></div><span>{statusLabel(o.status)}</span></div>) : <div className="customer-empty-state"><span>▤</span><b>لا توجد طلبات حتى الآن</b><p>ابدأ باكتشاف الخدمات المناسبة لمناسبتك وأرسل طلبك لمقدم الخدمة.</p><Link href="/account/dashboard/services">اكتشف الخدمات</Link></div>}
            </section>
            <section className="customer-panel customer-discovery-panel">
              <div className="customer-panel-head"><div><span className="customer-kicker">اكتشف خيارات تناسب مناسبتك</span><h2>خدمات مميزة</h2></div><Link href="/account/dashboard/services">عرض جميع الخدمات ←</Link></div>
              {servicesDiscoveryError ? <p className="customer-discovery-empty" role="alert">تعذر تحميل الخدمات: {servicesDiscoveryError}</p> : discoveryLoading ? <div className="customer-loading-state" role="status"><span className="customer-spinner" aria-hidden="true"/><span>جارٍ تحميل الخدمات المنشورة...</span></div> : discoveryServices.length ? <div className="customer-discovery-grid">
                {discoveryServices.slice(0, 4).map((service) => <article className="customer-discovery-card customer-discovery-card-media" key={service.id}>
                  {service.imageUrl ? <img src={service.imageUrl} alt={service.title} loading="lazy"/> : service.videoUrl ? <video src={service.videoUrl} controls preload="metadata"/> : <div className="customer-discovery-image-placeholder">✦</div>}
                  <span className="customer-discovery-tag">{service.category || "خدمات المناسبات"}{service.subcategory ? " · "+service.subcategory : ""}</span><h3>{service.title}</h3>
                  <p>{service.provider} · {service.city || "المملكة العربية السعودية"}</p>
                  <div className="customer-discovery-card-foot"><strong>{service.price > 0 ? service.price.toLocaleString("ar-SA") + " ر.س" : "حسب الطلب"}</strong><Link href={"/services/" + encodeURIComponent(service.slug)}>التفاصيل</Link></div>
                </article>)}
              </div> : <p className="customer-discovery-empty">لا توجد خدمات منشورة حالياً. ستظهر الخدمات المعتمدة هنا عند نشرها.</p>}
            </section>
            <section className="customer-panel customer-discovery-panel"><div className="customer-panel-head"><div><span className="customer-kicker">اختيارات الإدارة</span><h2>مقدمو الخدمات المميزون</h2></div><Link href="/account/dashboard/services">استكشف الخدمات ←</Link></div>{discoveryProviders.some(x=>x.featured)?<div className="customer-provider-grid">{discoveryProviders.filter(x=>x.featured).slice(0,4).map(provider=><article className="customer-provider-card customer-provider-card-rich" key={provider.id}>{provider.logoUrl?<img className="customer-provider-avatar-image" src={provider.logoUrl} alt={provider.name} loading="lazy"/>:<span className="customer-provider-avatar">{provider.name.slice(0,1)||"م"}</span>}<div><h3>{provider.name}</h3><p>{provider.city||"المملكة العربية السعودية"} · {provider.count} خدمات</p></div><Link href={"/providers/"+encodeURIComponent(provider.id)}>الملف الشخصي</Link></article>)}</div>:<p className="customer-discovery-empty">ستظهر هنا حسابات مقدمي الخدمات التي تميزها الإدارة.</p>}</section><section className="customer-panel customer-discovery-panel"><div className="customer-panel-head"><div><span className="customer-kicker">الأكثر طلباً</span><h2>الخدمات الأكثر طلباً</h2></div></div>{discoveryServices.some(x=>x.popularityCount>0)?<div className="customer-discovery-grid">{[...discoveryServices].filter(x=>x.popularityCount>0).sort((a,b)=>b.popularityCount-a.popularityCount).slice(0,4).map(service=><article className="customer-discovery-card customer-discovery-card-media" key={service.id}>{service.imageUrl?<img src={service.imageUrl} alt={service.title} loading="lazy"/>:service.videoUrl?<video src={service.videoUrl} controls preload="metadata"/>:<div className="customer-discovery-image-placeholder">✦</div>}<span className="customer-discovery-tag">{service.category}</span><h3>{service.title}</h3><p>{service.popularityCount.toLocaleString("ar-SA")} طلبات</p><Link href={"/services/"+encodeURIComponent(service.slug)}>تفاصيل الخدمة</Link></article>)}</div>:<p className="customer-discovery-empty">ستظهر الخدمات الأكثر طلباً عند توفر إحصاءات الطلبات المنشورة للخدمات.</p>}</section>{publishedOffers.length>0&&<section className="customer-panel customer-discovery-panel"><div className="customer-panel-head"><div><span className="customer-kicker">عروض المنصة</span><h2>العروض والباقات</h2></div></div><div className="customer-event-shortcuts">{publishedOffers.slice(0,6).map(offer=><article key={offer.id}><strong>{String(offer.title||"عرض خاص")}</strong><p>{String(offer.description||"")}</p></article>)}</div></section>}
            <section className="customer-panel customer-discovery-panel">
              <div className="customer-panel-head"><div><span className="customer-kicker">تعرّف على شركاء مناسبتك</span><h2>مقدمو الخدمات</h2></div><Link href="/account/dashboard/providers">عرض جميع مقدمي الخدمات ←</Link></div>
              {providersDiscoveryError ? <p className="customer-discovery-empty" role="alert">تعذر تحميل مقدمي الخدمات: {providersDiscoveryError}</p> : discoveryLoading ? <div className="customer-loading-state" role="status"><span className="customer-spinner" aria-hidden="true"/><span>جارٍ تحميل مقدمي الخدمات...</span></div> : discoveryProviders.length ? <div className="customer-provider-grid">
                {discoveryProviders.slice(0, 4).map((provider) => <article className="customer-provider-card customer-provider-card-rich" key={provider.id}>
                  {provider.logoUrl ? <img className="customer-provider-avatar-image" src={provider.logoUrl} alt={provider.name} loading="lazy"/> : <span className="customer-provider-avatar">{provider.name.slice(0, 1) || "م"}</span>}
                  <div><h3>{provider.name}</h3><p>{provider.city || "المملكة العربية السعودية"} · {provider.count} خدمات منشورة</p>{provider.categories.slice(0,3).map(category=><small key={category}>{category}</small>)}</div>
                  <Link href={"/providers/" + encodeURIComponent(provider.id)}>الملف الشخصي</Link>
                </article>)}
              </div> : <p className="customer-discovery-empty">سيظهر مقدمو الخدمات هنا عند توفر خدمات منشورة ومعتمدة.</p>}
            </section>
          </>}
          {active === "services" && <section className="customer-panel customer-full-discovery">
            <div className="customer-discovery-heading"><div><span className="customer-kicker">دليلك لتجهيز مناسبتك</span><h2>اكتشف ما يناسب مناسبتك</h2><p>ابحث عن الخدمات حسب الاسم أو التصنيف أو المدينة، ثم افتح التفاصيل لاختيار ما يناسبك.</p>{providerFilter && <p className="customer-discovery-filter">عرض خدمات: {providerFilter} <button type="button" onClick={() => router.replace("/account/dashboard/services")}>إزالة التصفية</button></p>}</div><span className="customer-count">{visibleDiscoveryServices.length} خدمة</span></div><form className="customer-support-form marketplace-filter-form" action="/account/dashboard/services" method="get"><label>بحث عن خدمة<input name="q" defaultValue={searchParams.get("q")||""} placeholder="اسم الخدمة أو مقدمها أو تخصصها"/></label><label>التصنيف الرئيسي<select name="category" defaultValue={categoryFilter}><option value="">كل الخدمات</option>{(marketplaceCategories.some(x=>x.type==="service")?marketplaceCategories.filter(x=>x.type==="service"&&(x.level==="category"||!x.parentId)):serviceTaxonomy).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>التخصص الفرعي<select name="subcategory" defaultValue={subcategoryFilter}><option value="">كل التخصصات</option>{(marketplaceCategories.some(x=>x.type==="service")?marketplaceCategories.filter(x=>x.type==="service"&&x.parentId):serviceTaxonomy.flatMap(x=>x.children)).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>المدينة<select name="city" defaultValue={cityFilter}><option value="">كل المدن</option>{["الرياض","جدة","مكة المكرمة","المدينة المنورة","الدمام","الخبر","الطائف","أبها","تبوك","بريدة","حائل","جازان"].map(x=><option key={x}>{x}</option>)}</select></label><label>نوع المناسبة<select name="event" defaultValue={eventFilter}><option value="">كل المناسبات</option>{(marketplaceCategories.some(x=>x.type==="event")?marketplaceCategories.filter(x=>x.type==="event"):eventTaxonomy).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>أقل سعر<input name="minPrice" type="number" min="0" defaultValue={minPriceFilter||""}/></label><label>أعلى سعر<input name="maxPrice" type="number" min="0" defaultValue={maxPriceFilter||""}/></label><label>التقييم<select name="rating" defaultValue={ratingFilter||""}><option value="">كل التقييمات</option><option value="4">4 نجوم فأعلى</option><option value="4.5">4.5 فأعلى</option></select></label><button type="submit">تطبيق البحث والتصفية</button></form>
            {discoveryLoading ? <div className="customer-loading-state" role="status"><span className="customer-spinner" aria-hidden="true"/><span>جارٍ تحميل الخدمات المنشورة...</span></div> : visibleDiscoveryServices.length ? <div className="customer-discovery-grid customer-discovery-grid-full">
              {visibleDiscoveryServices.map(service => <article className="customer-discovery-card customer-discovery-card-media" key={service.id}>
                {service.imageUrl ? <img src={service.imageUrl} alt={service.title} loading="lazy"/> : <div className="customer-discovery-image-placeholder">✦</div>}
                <span className="customer-discovery-tag">{service.category || "خدمات المناسبات"}</span><h3>{service.title}</h3>
                <p>{service.provider} · {service.city || "المملكة العربية السعودية"}</p>
                <div className="customer-discovery-card-foot"><strong>{service.price > 0 ? service.price.toLocaleString("ar-SA") + " ر.س" : "حسب الطلب"}</strong><Link href={"/services/" + encodeURIComponent(service.slug)}>تفاصيل الخدمة</Link></div>
              </article>)}
            </div> : <div className="customer-empty-state"><b>لا توجد خدمات منشورة حالياً</b><p>ستظهر الخدمات المعتمدة هنا عند نشرها.</p></div>}
          </section>}
          {active === "providers" && <section className="customer-panel customer-full-discovery">
            <div className="customer-panel-head"><div><span className="customer-kicker">تعرّف على شركاء مناسبتك</span><h2>مقدمو الخدمات</h2></div><span className="customer-count">{discoveryProviders.length} مقدم خدمة</span></div>
            {providersDiscoveryError ? <p className="customer-discovery-empty" role="alert">تعذر تحميل مقدمي الخدمات: {providersDiscoveryError}</p> : discoveryLoading ? <div className="customer-loading-state" role="status"><span className="customer-spinner" aria-hidden="true"/><span>جارٍ تحميل مقدمي الخدمات...</span></div> : discoveryProviders.length ? <div className="customer-provider-grid customer-provider-grid-full">
              {discoveryProviders.map(provider => <article className="customer-provider-card customer-provider-card-rich" key={provider.id}>
                {provider.logoUrl ? <img className="customer-provider-avatar-image" src={provider.logoUrl} alt={provider.name} loading="lazy"/> : <span className="customer-provider-avatar">{provider.name.slice(0, 1) || "م"}</span>}
                <div><h3>{provider.name}</h3><p>{provider.city || "المملكة العربية السعودية"} · {provider.count} خدمات منشورة</p>{provider.categories.slice(0,4).map(category=><small key={category}>{category}</small>)}</div>
                <Link href={"/providers/" + encodeURIComponent(provider.id)}>عرض الملف الشخصي</Link>
              </article>)}
            </div> : <div className="customer-empty-state"><b>لا يوجد مقدمو خدمات منشورون حالياً</b><p>سيظهر مقدمو الخدمات هنا عند نشر خدماتهم واعتمادها.</p></div>}
          </section>}
          {active === "orders" && <section className="customer-panel"><div className="customer-panel-head"><div><span className="customer-kicker">متابعة التعاملات</span><h2>طلباتي</h2><div className="customer-order-shortcuts"><Link href="/account/messages">محادثاتي</Link><Link href="/account/reviews">تقييماتي</Link><Link href="/account/complaints">الشكاوى والنزاعات</Link></div></div><span className="customer-count">{orders.length} طلب</span></div>
            {orders.length ? orders.map(o => <article className="customer-row customer-order-row" key={o.id}><div><b>{String(o.eventType || o.serviceTitle || "طلب مناسبة")}</b><small>رقم {o.id} · {String(o.city || "لم تحدد المدينة")} · {dateLabel(o.createdAt)}</small>{Boolean(o.eventDate) && <small>موعد المناسبة: {String(o.eventDate)} · {String(o.eventTime||"—")} · مدة الخدمة {Number(o.durationMinutes||60)} دقيقة</small>}{Array.isArray(o.items) && o.items.map((raw,index)=>{const item=raw as Record<string,unknown>;const values=item.customizations&&typeof item.customizations==="object"?Object.entries(item.customizations as Record<string,unknown>).map(([key,value])=>{const labels=item.customizationLabels&&typeof item.customizationLabels==="object"?item.customizationLabels as Record<string,unknown>:{};return String(labels[key]||key)+": "+String(value);}).join("، "):"";return <small key={index}>{String(item.serviceTitle||item.pricingLabel||"الخدمة")}{values?" · "+values:""}</small>;})}</div><div className="customer-order-actions"><span>{statusLabel(o.status)}</span><button onClick={() => void openOrderConversation(o)}>مراسلة مقدم الخدمة</button>{["new", "pending"].includes(String(o.status || "new")) && <button className="customer-remove" onClick={() => cancelOrder(o)}>إلغاء الطلب</button>}</div></article>) : <div className="customer-empty-state"><span>▤</span><b>لا توجد طلبات مرتبطة بحسابك</b><p>ستظهر هنا الطلبات التي تنشئها من الخدمات المنشورة.</p><Link href="/account/dashboard/services">تصفح الخدمات</Link></div>}
          </section>}
          {active === "orders" && quotations.length > 0 && <section className="customer-panel"><div className="customer-panel-head"><h2>عروض الأسعار الواردة</h2><span className="customer-count">{quotations.length} عرض</span></div>{quotations.map(q=><article className="customer-row" key={q.id}><div><b>{String(q.total || 0)} ر.س</b><small>الطلب: {String(q.orderId || "—")} · {dateLabel(q.createdAt)}</small><p>{String(q.notes || "")}</p></div>{q.status === "sent" && ["new", "pending"].includes(String(orders.find(order => order.id === q.orderId)?.status || "new")) ? <div className="customer-order-actions"><button onClick={() => void respondQuotation(q,"accepted")}>قبول العرض</button><button onClick={() => void respondQuotation(q,"revision_requested")}>طلب تعديل</button><button className="customer-remove" onClick={() => void respondQuotation(q,"rejected")}>رفض العرض</button></div> : <div><span>{q.status === "sent" ? "انتهت إمكانية الرد بعد تحديث حالة الطلب" : statusLabel(q.status)}</span>{Boolean(q.customerNotes) && <small>ملاحظات العميل: {String(q.customerNotes)}</small>}</div>}</article>)}</section>}
          {active === "cart" && <section className="customer-panel"><div className="customer-panel-head"><div><span className="customer-kicker">قائمة الاختيارات</span><h2>سلة الخدمات</h2></div><span className="customer-count">{cart.length} عنصر</span></div>
            {cart.length ? <><div className="customer-cart-summary"><span>عدد الخدمات: <b>{cart.length}</b></span><span>الإجمالي التقديري: <b>{cart.reduce((sum, item) => sum + Number(item.estimatedTotal || (Number(item.unitPrice || 0) * Number(item.quantity || 1))), 0).toLocaleString("ar-SA")} ر.س</b></span></div>{cart.map(item => <article className="customer-row customer-cart-item" key={item.id}><div className="customer-cart-item-main">{typeof item.serviceImageUrl === "string" && item.serviceImageUrl && <img className="customer-saved-service-image" src={item.serviceImageUrl} alt={String(item.serviceTitle || "صورة الخدمة")} loading="lazy"/>}<b>{String(item.serviceTitle || item.serviceSlug || "خدمة محفوظة")}</b><small>{String(item.providerName || "مقدم الخدمة")} · {String(item.city || "المدينة غير محددة")}</small><small>الخيار: {String(item.pricingLabel || "الخيار الأساسي")} · {Number(item.unitPrice || 0).toLocaleString("ar-SA")} ر.س / {String(item.unit || "خدمة")}</small><small>الكمية: {Number(item.quantity || 1)} · الإجمالي: {Number(item.estimatedTotal || 0).toLocaleString("ar-SA")} ر.س</small>{Boolean(item.eventDate) && <small>تاريخ المناسبة: {String(item.eventDate)}</small>}{Boolean(item.customizationNotes) && <small>المتطلبات: {String(item.customizationNotes)}</small>}<Link href={"/services/" + encodeURIComponent(String(item.serviceSlug || ""))}>تعديل الخيارات أو تفاصيل الخدمة</Link></div><div className="customer-cart-item-actions"><div className="customer-cart-quantity"><button type="button" aria-label="تقليل الكمية" onClick={async()=>{if(!firestore)return;const q=Math.max(1,Number(item.quantity||1)-1);await updateDoc(doc(firestore,"customerCart",item.id),{quantity:q,estimatedTotal:Number(item.unitPrice||0)*q,updatedAt:serverTimestamp()});}}>−</button><b>{Number(item.quantity||1)}</b><button type="button" aria-label="زيادة الكمية" onClick={async()=>{if(!firestore)return;const q=Math.min(1000,Number(item.quantity||1)+1);await updateDoc(doc(firestore,"customerCart",item.id),{quantity:q,estimatedTotal:Number(item.unitPrice||0)*q,updatedAt:serverTimestamp()});}}>+</button></div><button className="customer-remove" onClick={() => removeSavedItem("customerCart", item.id)}>إزالة</button></div></article>)}
              <form className="customer-support-form customer-cart-checkout" onSubmit={(event) => { event.preventDefault(); void checkoutCart(); }}>
                <h3>بيانات المناسبة وإرسال الطلبات</h3>
                <p>سيتم إنشاء طلب مستقل لكل مقدم خدمة في السلة، مع إرسال عناصره معاً. هذه الخطوة لا تنفذ أي دفع إلكتروني.</p>
                <label>اسم العميل<input required maxLength={120} value={checkoutCustomerName} onChange={event => setCheckoutCustomerName(event.target.value)} placeholder="اسم صاحب الطلب" /></label>
                <label>تاريخ المناسبة<input type="date" required value={checkoutDate} onChange={event => setCheckoutDate(event.target.value)} /></label>
                <label>وقت المناسبة<input type="time" required value={checkoutTime} onChange={event => setCheckoutTime(event.target.value)} /></label>
                <label>المدينة<input required maxLength={100} value={checkoutCity} onChange={event => setCheckoutCity(event.target.value)} placeholder="مدينة تنفيذ الخدمات" /></label>
                <label>الموقع أو القاعة<input maxLength={300} value={checkoutVenue} onChange={event => setCheckoutVenue(event.target.value)} placeholder="اسم القاعة أو العنوان" /></label>
                <label>عدد الضيوف<input type="number" min="1" max="100000" required value={checkoutGuests} onChange={event => setCheckoutGuests(event.target.value)} /></label>
                <label>ملاحظات عامة<textarea rows={3} maxLength={4000} value={checkoutNotes} onChange={event => setCheckoutNotes(event.target.value)} placeholder="أي تفاصيل مشتركة تخص المناسبة" /></label>
                <button type="submit" disabled={busy || !cart.length}>{busy ? "جارٍ إرسال الطلبات..." : "تأكيد وإرسال الطلبات"}</button>
              </form>
            </> : <div className="customer-empty-state"><span>🛒</span><b>سلتك فارغة حالياً</b><p>أضف الخدمات التي ترغب في مراجعتها قبل إرسال طلبك.</p><Link href="/account/dashboard/services">اكتشف الخدمات</Link></div>}
          </section>}
          {active === "favorites" && <section className="customer-panel"><div className="customer-panel-head"><div><span className="customer-kicker">خياراتك المحفوظة</span><h2>المفضلة</h2></div><span className="customer-count">{favorites.length} خدمة</span></div>
            {favorites.length ? favorites.map(item => <div className="customer-row customer-favorite-row" key={item.id}>{typeof item.serviceImageUrl === "string" && item.serviceImageUrl && <img className="customer-saved-service-image" src={item.serviceImageUrl} alt={String(item.serviceTitle || "صورة الخدمة")} loading="lazy"/>}<div><b>{String(item.serviceTitle || item.serviceSlug || "خدمة محفوظة")}</b><small>{String(item.serviceSlug || "")}</small><Link href={"/services/" + encodeURIComponent(String(item.serviceSlug || ""))}>عرض الخدمة</Link></div><button className="customer-remove" onClick={() => removeSavedItem("customerFavorites", item.id)}>إزالة من المفضلة</button></div>) : <div className="customer-empty-state"><span>♡</span><b>لم تحفظ خدمات بعد</b><p>احتفظ بالخدمات التي تناسب مناسبتك لتعود إليها لاحقاً.</p><Link href="/account/dashboard/providers">استكشف مقدمي الخدمات</Link></div>}
          </section>}
          {active === "notifications" && <section className="customer-panel"><div className="customer-panel-head"><div><span className="customer-kicker">ابقَ على اطلاع</span><h2>الإشعارات</h2></div><span className="customer-count">{unread} غير مقروء</span></div>
            {notices.length ? notices.map(n => <button type="button" className={"customer-row customer-notice-row " + (n.isRead === true ? "read" : "unread")} key={n.id} onClick={() => markNotificationRead(n)}><div><b>{String(n.title || n.message || "إشعار من المنصة")}</b><small>{dateLabel(n.createdAt)}</small></div><span>{n.isRead === true ? "مقروء" : "تحديد كمقروء"}</span></button>) : <div className="customer-empty-state"><span>♢</span><b>لا توجد إشعارات</b><p>ستظهر هنا التحديثات المرتبطة بحسابك وطلباتك.</p></div>}
          </section>}
          {active === "messages" && <section className="customer-panel customer-messages-panel"><div className="customer-panel-head"><div><span className="customer-kicker">التواصل مع مقدمي الخدمات</span><h2>المحادثات</h2></div></div><p className="customer-more-intro">اختر أحد طلباتك لفتح محادثة آمنة مع مقدم الخدمة المرتبط به.</p><ConversationInbox backHref="/account/dashboard?section=messages" />{orders.length ? orders.map(order => <article className="customer-row" key={order.id}><div><b>{String(order.eventType || order.serviceTitle || "محادثة الطلب")}</b><small>الطلب: {order.id.slice(0, 10)} · {dateLabel(order.createdAt)}</small></div><button type="button" disabled={busy} onClick={() => void openCustomerConversation(order)}>فتح المحادثة</button></article>) : <p className="customer-empty">لا توجد طلبات يمكن بدء محادثة بشأنها حالياً.</p>}</section>}
          {active === "support" && <div className="customer-support-layout"><section className="customer-panel"><span className="customer-kicker">نحن هنا للمساعدة</span><h2>إرسال طلب دعم أو شكوى</h2><p><Link href="/account/complaints">تقديم شكوى مرتبطة بطلب ومتابعة حالتها</Link></p><form className="customer-support-form" onSubmit={submitSupport}><label>عنوان الطلب<input required maxLength={160} value={subject} onChange={e => setSubject(e.target.value)} placeholder="اكتب عنواناً واضحاً للطلب" /></label><label>التصنيف<select value={category} onChange={e => setCategory(e.target.value)}><option>مشكلة في طلب</option><option>شكوى على مقدم خدمة</option><option>بلاغ عن محادثة</option><option>مشكلة تقنية</option><option>استفسار عام</option><option>أخرى</option></select></label><label>رقم المحادثة (اختياري)<input value={conversationId} onChange={e => setConversationId(e.target.value)} placeholder="معرّف المحادثة" /></label><label>التفاصيل<textarea required minLength={10} maxLength={4000} rows={5} value={description} onChange={e => setDescription(e.target.value)} placeholder="اشرح المشكلة أو الاستفسار بالتفصيل..." /></label><label>مرفق صورة (اختياري)<input type="file" accept="image/*" onChange={e => setAttachment(e.target.files?.[0] || null)} /></label><button disabled={busy}>{busy ? "جارٍ الإرسال..." : "إرسال طلب الدعم"}</button></form></section>
            <section className="customer-panel"><span className="customer-kicker">سجل المتابعة</span><h2>طلباتي السابقة</h2>{tickets.length ? tickets.map(t => <div className="customer-row" key={t.id}><div><b>{String(t.subject || "طلب دعم")}</b><small>{dateLabel(t.createdAt)} · {String(t.category || "دعم")}</small></div><span>{statusLabel(t.status)}</span></div>) : <p className="customer-empty">لم ترسل طلبات دعم بعد.</p>}</section></div>}
          {active === "more" && <section className="customer-panel customer-more-panel">
            <div className="customer-panel-head"><div><span className="customer-kicker">كل أقسام مساحتك في مكان واحد</span><h2>المزيد</h2></div></div>
            <p className="customer-more-intro">اختر القسم الذي تريد الانتقال إليه لإدارة حسابك ومتابعة خدمات مناسبتك.</p>
            <div className="customer-more-groups">
              {customerMoreGroups.map(group => <section className="customer-more-group" key={group.title}>
                <div className="customer-more-group-heading"><h3>{group.title}</h3><p>{group.description}</p></div>
                <div className="customer-more-grid">
                  {nav.filter(([key]) => (group.keys as readonly string[]).includes(key)).map(([key, label, icon]) => <button type="button" className="customer-more-item" key={key} onClick={() => navigateCustomerSection(key)}>
                    <span aria-hidden="true"><CustomerSectionIcon name={key}/></span><b>{key === "support" ? "المساعدة والشكاوى" : label}</b><small>{key === "overview" ? "ملخص نشاطك" : key === "services" ? "اكتشف الخدمات المتاحة" : key === "providers" ? "تصفح مقدمي الخدمات" : key === "orders" ? "طلباتك وعروض الأسعار" : key === "cart" ? "الخدمات التي أضفتها" : key === "favorites" ? "الخدمات المحفوظة" : key === "notifications" ? "تنبيهات وتحديثات الحساب" : key === "messages" ? "مراسلة مقدمي الخدمات المرتبطين بطلباتك" : key === "support" ? "المساعدة والشكاوى" : key === "payments" ? "حالة المدفوعات والفواتير" : "بياناتك وإعدادات حسابك"}</small><i>←</i>
                  </button>)}
                </div>
              </section>)}
            </div>
            <div className="customer-more-grid customer-more-home-grid"><Link className="customer-more-item customer-more-home-link" href="/"><span aria-hidden="true"><CustomerSectionIcon name="overview"/></span><b>الصفحة الرئيسية للمنصة</b><small>العودة إلى واجهة المنصة العامة مع الاحتفاظ بتسجيل الدخول</small><i>←</i></Link><button type="button" className="customer-more-item customer-more-logout" onClick={logout}><span aria-hidden="true">↪</span><b>تسجيل الخروج</b><small>إنهاء الجلسة الحالية والخروج من حساب العميل</small><i>←</i></button></div>
            <div className="customer-integration-list">
              <h3>التكاملات الخارجية في المرحلة التجريبية</h3>
              <p>لن يتم تفعيل أي تكامل خارجي أو إرسال بيانات إلى مزود خارجي خلال مرحلة التجربة. ستظهر رسالة توضيحية عند الوصول إلى أي وظيفة تحتاج إلى ذلك.</p>
              <ul><li>بوابات الدفع الإلكتروني المعتمدة.</li><li>خدمات الرسائل النصية وواتساب والإشعارات الفورية.</li><li>خرائط ومزودو خدمات تحديد المواقع.</li><li>خدمات التحقق الحكومي والتجاري.</li></ul>
            </div>
          </section>}
          {active === "payments" && <section className="customer-panel customer-payment-panel">
            <span className="customer-kicker">المدفوعات والفواتير</span><h2>حالة الدفع في المنصة</h2>
            <DemoIntegrationNotice serviceName="بوابات الدفع الإلكتروني المعتمدة في المملكة العربية السعودية" detail="هذه صفحة تجريبية فقط. لم يتم ربط منصة Saudi Events حالياً بأي بوابة دفع إلكتروني معتمدة، ولا يمكن تنفيذ أو تحصيل أي دفعات مالية حقيقية من خلال المنصة." />
            <div className="customer-payment-status"><b>حالة التكامل:</b><span>غير مربوط — وضع تجريبي</span></div>
            <p className="customer-settings-copy">يمكنك مراجعة عروض الأسعار والطلبات من أقسامها. لا تعتبر أي قيمة ظاهرة في السلة أو عرض السعر عملية دفع أو فاتورة مدفوعة.</p>
          </section>}
          {active === "settings" && <section className="customer-panel customer-settings-panel"><span className="customer-kicker">بياناتك الشخصية</span><h2>إعدادات الحساب</h2><p className="customer-settings-copy">حدّث بيانات التواصل التي تساعد مقدمي الخدمات على متابعة طلباتك.</p><form className="customer-support-form" onSubmit={saveProfile}><label>الاسم الكامل<input required minLength={2} maxLength={100} value={profile.displayName} onChange={e => setProfile(p => ({ ...p, displayName: e.target.value }))} /></label><label>البريد الإلكتروني<input value={profile.email} readOnly disabled /></label><label>رقم الهاتف<input type="tel" maxLength={25} value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} placeholder="+966..." /></label><label>المدينة<input maxLength={80} value={profile.city} onChange={e => setProfile(p => ({ ...p, city: e.target.value }))} placeholder="مثال: الرياض" /></label><button disabled={busy}>{busy ? "جارٍ الحفظ..." : "حفظ التغييرات"}</button><button type="button" disabled={busy || !profile.email} onClick={async()=>{if(!firebaseAuth||!profile.email)return;setBusy(true);setMessage("");try{await sendPasswordResetEmail(firebaseAuth,profile.email);setMessage("إذا كان البريد مسجلاً، فسيصلك رابط إعادة تعيين كلمة المرور.");}catch{setMessage("تعذر طلب إعادة تعيين كلمة المرور حالياً. حاول لاحقاً.");}finally{setBusy(false);}}}>إرسال رابط إعادة تعيين كلمة المرور</button></form><div className="customer-danger-zone"><div><b>تسجيل الخروج</b><small>إنهاء الجلسة الحالية على هذا الجهاز.</small></div><button className="customer-remove" onClick={logout}>تسجيل الخروج</button></div></section>}
        </>}
        {message && <p className="customer-message" role="status">{message}</p>}
      </div>
      <nav className="customer-bottom-nav" aria-label="تنقل حساب العميل">
        <button type="button" className={active === "overview" ? "active" : ""} onClick={() => navigateCustomerSection("overview")} aria-current={active === "overview" ? "page" : undefined}><CustomerSectionIcon name="overview"/><small>الرئيسية</small></button>
        <button type="button" className={active === "services" ? "active" : ""} onClick={() => navigateCustomerSection("services")} aria-current={active === "services" ? "page" : undefined}><CustomerSectionIcon name="services"/><small>الخدمات</small></button>
        <button type="button" className={active === "providers" ? "active" : ""} onClick={() => navigateCustomerSection("providers")} aria-current={active === "providers" ? "page" : undefined}><CustomerSectionIcon name="providers"/><small>المقدمون</small></button>
        <button type="button" className={active === "cart" ? "active" : ""} onClick={() => navigateCustomerSection("cart")} aria-current={active === "cart" ? "page" : undefined}><CustomerSectionIcon name="cart"/><small>السلة{cart.length > 0 ? ` (${cart.length})` : ""}</small></button>
        <button type="button" className={active === "more" || active === "settings" || active === "payments" || active === "support" || active === "favorites" || active === "notifications" || active === "orders" || active === "messages" ? "active" : ""} onClick={() => navigateCustomerSection("more")} aria-current={active === "more" ? "page" : undefined}><CustomerSectionIcon name="more"/><small>المزيد</small></button>
      </nav>
    </section>
  </main>;
}

export default function CustomerDashboard() {
  return <Suspense fallback={<main className="customer-workspace" dir="rtl" />}><CustomerDashboardContent /></Suspense>;
}
