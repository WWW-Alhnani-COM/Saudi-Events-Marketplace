"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { firebaseAuth, firestore } from "../../lib/firebase/client";
import { uploadProviderMedia } from "../../lib/media/imagekit-upload";
import { ProviderStandaloneChrome } from "../provider-standalone-chrome";

type Product = {
  id: string; ownerUid: string; providerId: string; title: string; description: string;
  sku: string; category: string; price: number; stock: number; status: string;
  active: boolean; providerPaused?: boolean; imageUrl?: string; imageStoragePath?: string; imageKitFileId?: string; images?: Array<{url:string;storagePath:string;fileId?:string;mediaType?:"image"|"video"}>;
  variants?: Array<{ name: string; value: string; sku?: string; priceDelta?: number; stock?: number }>;
};
const money = (value: number) => Number(value || 0).toLocaleString("ar-SA", { maximumFractionDigits: 2 }) + " ر.س";
const statusLabel: Record<string, string> = { pending: "بانتظار المراجعة", published: "منشور", rejected: "مرفوض", draft: "مسودة" };

export default function ProviderProductsPage() {
  const [uid, setUid] = useState("");
  const [providerId, setProviderId] = useState("");
  const [providerName, setProviderName] = useState("");
  const [verified, setVerified] = useState(false);
  const [items, setItems] = useState<Product[]>([]);
  const [editing, setEditing] = useState("");
  const [editingProviderPaused, setEditingProviderPaused] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [variantsText, setVariantsText] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [gallery, setGallery] = useState<Array<{url:string;storagePath:string}>>([]);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const auth = firebaseAuth; const db = firestore;
    if (!auth || !db) return;
    return onAuthStateChanged(auth, async user => {
      if (!user) { setUid(""); setProviderId(""); setProviderName(""); setVerified(false); setItems([]); setMessage("سجّل الدخول بحساب مقدم الخدمة."); return; }
      setUid(user.uid); setProviderId(""); setProviderName(""); setVerified(false); setItems([]); setEditing("");
      try {
        const result = await getDocs(query(collection(db, "providers"), where("ownerUid", "==", user.uid)));
        const match = result.docs.find(entry => entry.data().status === "approved" && entry.data().active === true);
        if (!match) { setProviderId(""); setVerified(false); setMessage("لا يوجد ملف مقدم خدمة معتمد مرتبط بهذا الحساب."); return; }
        const data = match.data();
        setProviderId(match.id);
        setProviderName(String(data.businessName || data.displayName || user.displayName || "مقدم خدمة"));
        setVerified(data.verificationStatus === "verified" && data.isVerified === true);
      } catch { setMessage("تعذر تحميل بيانات مقدم الخدمة."); }
    });
  }, []);

  useEffect(() => {
    const db = firestore;
    if (!uid || !db) return;
    return onSnapshot(query(collection(db, "providerProducts"), where("ownerUid", "==", uid), orderBy("createdAt", "desc")),
      snapshot => setItems(snapshot.docs.map(entry => ({ id: entry.id, ...entry.data() } as Product))),
      () => setMessage("تعذر تحميل المنتجات. تحقق من صلاحيات قاعدة البيانات والفهارس."));
  }, [uid]);

  const visibleItems = useMemo(() => items.filter(item => (filter === "all" || (filter === "paused" ? item.providerPaused === true : item.status === filter)) && (!search.trim() || [item.title, item.sku, item.category, item.description].join(" ").toLocaleLowerCase("ar").includes(search.trim().toLocaleLowerCase("ar")))), [items, filter, search]);
  function resetForm() {
    setEditing(""); setEditingProviderPaused(false); setTitle(""); setDescription(""); setSku(""); setCategory(""); setPrice(""); setStock("0"); setVariantsText(""); setImage(null); setGallery([]); setGalleryFiles([]);
  }
  function startEdit(item: Product) {
    setEditing(item.id); setEditingProviderPaused(item.providerPaused === true); setImage(null); setTitle(item.title); setDescription(item.description); setSku(item.sku);
    setCategory(item.category); setPrice(String(item.price)); setStock(String(item.stock));
    setVariantsText((item.variants || []).map(v => [v.name, v.value, v.sku || "", v.priceDelta ?? 0, v.stock ?? 0].join("|")).join("\n"));
    setGallery(item.images || (item.imageUrl ? [{url:item.imageUrl,storagePath:item.imageStoragePath||""}] : [])); setGalleryFiles([]);
    setMessage("");
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!uid || !providerId || !firestore) { setMessage("تعذر تحديد حساب مقدم الخدمة."); return; }
    if (!verified) { setMessage("يلزم إكمال توثيق الحساب قبل إدارة المنتجات."); return; }
    const numericPrice = Number(price), numericStock = Number(stock);
    if (!title.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0 || !Number.isInteger(numericStock) || numericStock < 0) {
      setMessage("تحقق من اسم المنتج والسعر والمخزون."); return;
    }
    const variants = variantsText.split("\n").map(line => line.trim()).filter(Boolean).map(line => {
      const [name, value, variantSku = "", delta = "0", quantity = "0"] = line.split("|").map(part => part.trim());
      return { name, value, sku: variantSku, priceDelta: Number(delta), stock: Number(quantity) };
    });
    if (variants.some(v => !v.name || !v.value || !Number.isFinite(v.priceDelta) || !Number.isInteger(v.stock) || v.stock < 0)) {
      setMessage("صيغة الخيارات غير صحيحة. استخدم: اسم الخيار|القيمة|SKU|فرق السعر|المخزون."); return;
    }
    if (variants.length > 50) { setMessage("الحد الأقصى لمتغيرات المنتج هو 50 خياراً."); return; }
    if (variants.some(v => numericPrice + v.priceDelta <= 0)) { setMessage("يجب أن يكون السعر النهائي لكل متغير أكبر من صفر."); return; }
    const normalizedSku = sku.trim().toLocaleLowerCase("ar");
    if (normalizedSku && items.some(item => item.id !== editing && String(item.sku || "").trim().toLocaleLowerCase("ar") === normalizedSku)) {
      setMessage("رمز SKU مستخدم بالفعل في منتج آخر ضمن نشاطك."); return;
    }
    if (gallery.length + galleryFiles.length > 8 || galleryFiles.some(file => file.size > 5*1024*1024 || !["image/jpeg","image/png","image/webp"].includes(file.type))) { setMessage("يسمح بثماني صور كحد أقصى، بصيغ JPG أو PNG أو WebP وبحجم 5 ميجابايت للصورة."); return; }
    setBusy(true); setMessage("");
    try {
      const user = firebaseAuth?.currentUser;
      if ((image || galleryFiles.length) && !user) throw new Error("سجّل الدخول مجدداً قبل رفع الصور.");
      let imageUrl: string | undefined;
      let imageStoragePath: string | undefined;
      let imageKitFileId: string | undefined;
      if (image) {
        if (image.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(image.type)) {
          throw new Error("صورة المنتج يجب أن تكون JPG أو PNG أو WebP وبحجم لا يتجاوز 5 ميجابايت.");
        }
        const uploadedImage = await uploadProviderMedia(image, user!);
        imageUrl = uploadedImage.url;
        imageStoragePath = uploadedImage.filePath;
        imageKitFileId = uploadedImage.fileId;
      }
      const uploaded:Array<{url:string;storagePath:string;fileId:string;mediaType:"image"}>=[];
      for(const file of galleryFiles){
        if(file.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("صور المنتج يجب أن تكون JPG أو PNG أو WebP وبحجم لا يتجاوز 5 ميجابايت.");
        const result=await uploadProviderMedia(file,user!);
        uploaded.push({url:result.url,storagePath:result.filePath,fileId:result.fileId,mediaType:"image"});
      }
      const payload = {
        title: title.trim(), description: description.trim(), sku: sku.trim(), category: category.trim(),
        price: numericPrice, stock: numericStock, variants, images:[...gallery,...uploaded],
        // Older product records may not contain this field; always send a valid boolean for Firestore rules.
        providerPaused: editing ? editingProviderPaused : false,
        ...(imageUrl ? { imageUrl, imageStoragePath, imageKitFileId } : {}),
        updatedAt: serverTimestamp(),
      };
      if (editing) await updateDoc(doc(firestore, "providerProducts", editing), payload);
      else await addDoc(collection(firestore, "providerProducts"), {
        ...payload, ownerUid: uid, providerId, providerName, status: "pending", active: false,
        providerPaused: false, createdAt: serverTimestamp(),
      });
      setMessage(editing ? "تم تحديث بيانات المنتج." : "تم إرسال المنتج للمراجعة قبل نشره في المنصة.");
      resetForm();
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر حفظ المنتج."); }
    finally { setBusy(false); }
  }
  async function pause(item: Product) {
    if (!firestore || !verified) return;
    try {
      await updateDoc(doc(firestore, "providerProducts", item.id), { providerPaused: !item.providerPaused, updatedAt: serverTimestamp() });
      setMessage(item.providerPaused ? "تمت إعادة تفعيل المنتج." : "تم إيقاف المنتج من حسابك.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر تغيير حالة المنتج."); }
  }
  async function remove(item: Product) {
    if (!firestore || !verified || !["pending", "draft", "rejected"].includes(item.status)) {
      setMessage("لا يمكن حذف منتج منشور؛ أوقفه أولاً واطلب من الإدارة إزالته."); return;
    }
    if (!window.confirm("هل تريد حذف هذا المنتج نهائياً؟")) return;
    try { await deleteDoc(doc(firestore, "providerProducts", item.id)); setMessage("تم حذف المنتج."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "تعذر حذف المنتج."); }
  }

  return <ProviderStandaloneChrome page="products">
    <main className="provider-standalone-page" dir="rtl" style={{ maxWidth: 1180, margin: "0 auto", padding: "24px 20px 48px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <div><small>كتالوج النشاط التجاري</small><h1>إدارة المنتجات</h1><p>إدارة مستقلة للمنتجات والمخزون والخيارات، منفصلة عن الخدمات والحجوزات.</p></div>
        <Link href="/provider/services" className="button button-outline">الانتقال إلى إدارة الخدمات</Link>
      </header>
      {!verified && <aside role="note" style={{ padding: 14, border: "1px solid #d9a441", borderRadius: 12, margin: "16px 0" }}>إدارة المنتجات تتطلب اعتماد الحساب وإكمال التوثيق. يمكنك الاطلاع على هذه الصفحة حتى استكمال التوثيق.</aside>}
      {message && <p role="status" style={{ padding: 12, borderRadius: 10, background: "var(--surface-muted, #f5f6f8)" }}>{message}</p>}
      <section className="provider-panel" style={{ margin: "18px 0" }}>
        <h2>{editing ? "تعديل المنتج" : "إضافة منتج جديد"}</h2>
        <form onSubmit={save} style={{ display: "grid", gap: 14 }}>
          <div className="provider-form-grid">
            <label className="provider-field"><span>اسم المنتج</span><input required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} /></label>
            <label className="provider-field"><span>SKU / رمز المنتج</span><input maxLength={80} value={sku} onChange={e => setSku(e.target.value)} /></label>
            <label className="provider-field"><span>التصنيف</span><input maxLength={100} value={category} onChange={e => setCategory(e.target.value)} placeholder="مثال: مستلزمات الضيافة" /></label>
            <label className="provider-field"><span>السعر (ر.س)</span><input required type="number" min="0.01" step="0.01" value={price} onChange={e => setPrice(e.target.value)} /></label>
            <label className="provider-field"><span>المخزون المتاح</span><input required type="number" min="0" step="1" value={stock} onChange={e => setStock(e.target.value)} /></label>
            <label className="provider-field"><span>الصورة الرئيسية (اختياري)</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setImage(e.target.files?.[0] || null)} /></label>
            <label className="provider-field"><span>معرض صور المنتج (حتى 8 صور)</span><input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={e => setGalleryFiles(Array.from(e.target.files||[]))}/></label>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",gridColumn:"1 / -1"}}>{gallery.map((item,index)=><div key={item.storagePath||item.url} style={{width:100}}><img src={item.url} alt="صورة المنتج" style={{width:90,height:75,objectFit:"cover",borderRadius:8}}/><button type="button" onClick={()=>setGallery(old=>old.filter((_,i)=>i!==index))}>إزالة</button></div>)}</div>
            <label className="provider-field" style={{ gridColumn: "1 / -1" }}><span>الوصف والمواصفات</span><textarea rows={4} maxLength={4000} value={description} onChange={e => setDescription(e.target.value)} /></label>
            <label className="provider-field" style={{ gridColumn: "1 / -1" }}><span>الخيارات والمتغيرات (سطر لكل خيار)</span><textarea rows={3} value={variantsText} onChange={e => setVariantsText(e.target.value)} placeholder={"المقاس|كبير|SKU-L|10|4\nاللون|ذهبي|SKU-G|0|8"} /></label>
          </div>
          <small>صيغة كل سطر: اسم الخيار|القيمة|SKU|فرق السعر|المخزون. اترك الخيارات فارغة إذا لم يحتج المنتج إلى متغيرات.</small>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="button button-primary" disabled={busy || !verified}>{busy ? "جارٍ الحفظ..." : editing ? "حفظ التعديلات" : "إرسال المنتج للمراجعة"}</button>
            {editing && <button type="button" className="button button-outline" onClick={resetForm}>إلغاء التعديل</button>}
          </div>
        </form>
      </section>
      <section className="provider-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div><h2>منتجات النشاط ({items.length})</h2><small>عرض {visibleItems.length} نتيجة مطابقة · مخزون منخفض: {items.filter(item => item.stock <= 5 && item.status === "published" && !item.providerPaused).length}</small></div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><input aria-label="البحث في المنتجات" placeholder="ابحث باسم المنتج أو SKU أو التصنيف" value={search} onChange={event => setSearch(event.target.value)} />
          <select aria-label="تصفية المنتجات" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">جميع المنتجات</option><option value="pending">بانتظار المراجعة</option><option value="published">المنشورة</option><option value="rejected">المرفوضة</option><option value="paused">الموقوفة</option>
          </select></div>
        </div>
        <div className="provider-table-wrap"><table className="provider-table"><thead><tr><th>المنتج</th><th>SKU</th><th>السعر</th><th>المخزون</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>
          {visibleItems.map(item => <tr key={item.id}><td><div className="provider-service-row-media">{(item.imageUrl || item.images?.[0]?.url) && <img src={item.imageUrl || item.images?.[0]?.url} alt={item.title} loading="lazy"/>}<div><strong>{item.title}</strong><small>{item.category || "بدون تصنيف"}</small></div></div></td><td>{item.sku || "—"}</td><td>{money(item.price)}</td><td>{item.stock}</td><td>{item.providerPaused ? "موقوف من مقدم الخدمة" : statusLabel[item.status] || item.status}</td><td><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}><button type="button" onClick={() => startEdit(item)} disabled={!verified}>تعديل</button><button type="button" onClick={() => void pause(item)} disabled={!verified || item.status !== "published"}>{item.providerPaused ? "إعادة التفعيل" : "إيقاف"}</button><button type="button" onClick={() => void remove(item)} disabled={!verified || !["pending", "draft", "rejected"].includes(item.status)}>حذف</button></div></td></tr>)}
          {!visibleItems.length && <tr><td colSpan={6}>لا توجد منتجات ضمن هذا التصنيف.</td></tr>}
        </tbody></table></div>
      </section>
      <p style={{ marginTop: 14, color: "var(--muted, #667085)" }}>ملاحظة: نشر المنتجات يخضع لمراجعة الإدارة. لا يؤدي تسجيل المنتج إلى خصم مخزون أو إنشاء عملية دفع أو حجز تلقائي.</p>
    </main>
  </ProviderStandaloneChrome>;
}
