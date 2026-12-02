"use client";

import Link from "next/link";
import {useRouter} from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { firebaseAuth, firestore } from "../../lib/firebase/client";
import type { MarketplaceService } from "../../lib/demo-services";
import { formatPrice } from "../../lib/demo-services";
import { Container } from "../../components/ui/container";
import { SiteHeader } from "../../components/site-header";
import { SiteFooter } from "../../components/site-footer";

type LiveService = MarketplaceService & { serviceId?: string; providerId?: string; providerUid?: string; isLive?: boolean; imageUrl?: string; media?: {url:string;mediaType?:"image"|"video";durationSeconds?:number}[]; options?: {id:string;label:string;type:"text"|"number"|"select"|"boolean";required?:boolean;choices?:string[];min?:number;max?:number}[] };
export function ServiceDetailClient({ service }: { service: LiveService }) {
  const router=useRouter();
  const [pricingId, setPricingId] = useState(service.pricing[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [showRequest, setShowRequest] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventDetails, setEventDetails] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [eventCity, setEventCity] = useState(service.city);
  const [venue, setVenue] = useState("");
  const [guestCount, setGuestCount] = useState("1");
  const [requestError, setRequestError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [favorite, setFavorite] = useState(false);
  const [savingCart, setSavingCart] = useState(false);
  const [customizations, setCustomizations] = useState<Record<string,string>>({});
  const selectedPricing = service.pricing.find((item) => item.id === pricingId) ?? service.pricing[0];
  const total = useMemo(() => selectedPricing ? selectedPricing.price * quantity : 0, [selectedPricing, quantity]);
  useEffect(() => {
    let cancelled = false;
    async function loadFavoriteState() {
      const user = firebaseAuth?.currentUser;
      if (!user || !firestore || !service.slug) return;
      try {
        const saved = await getDocs(query(collection(firestore, "customerFavorites"), where("ownerUid", "==", user.uid), where("serviceSlug", "==", service.slug)));
        if (!cancelled) setFavorite(!saved.empty);
      } catch { /* The action will report any permission or connectivity issue. */ }
    }
    void loadFavoriteState();
    return () => { cancelled = true; };
  }, [service.slug]);

  async function requireCustomer() {
    const user = firebaseAuth?.currentUser;
    if (!user) { router.push("/account?mode=login&type=customer"); throw new Error("سجّل الدخول أولاً للمتابعة."); }
    if (!firestore) throw new Error("خدمة قاعدة البيانات غير متاحة حالياً.");
    const profile = await getDoc(doc(firestore, "users", user.uid));
    if (!profile.exists() || profile.data().role !== "customer" || profile.data().active !== true) throw new Error("هذه الميزة متاحة لحساب العميل النشط فقط.");
    return { user, db: firestore };
  }

  async function addToCart() {
    setCartMessage(""); setSavingCart(true);
    try {
      if (!service.isLive || !service.serviceId) throw new Error("لا يمكن إضافة خدمة غير منشورة إلى السلة.");
      const { user, db } = await requireCustomer();
      const found = await getDocs(query(collection(db, "customerCart"), where("ownerUid", "==", user.uid), where("serviceId", "==", service.serviceId), where("pricingOptionId", "==", String(pricingId))));
      const payload = {
        ownerUid: user.uid, serviceId: service.serviceId, serviceSlug: service.slug, serviceTitle: service.title,
        providerUid: service.providerUid || "", providerName: service.provider, city: eventCity || service.city, serviceImageUrl: service.imageUrl || "",
        pricingOptionId: String(pricingId), pricingLabel: selectedPricing?.label || "الخيار الأساسي",
        unit: selectedPricing?.unit || "خدمة", unitPrice: Number(selectedPricing?.price || 0),
        quantity, estimatedTotal: total, eventDate, guestCount: Math.max(1, Number(guestCount) || 1),
        customizationNotes: eventDetails.trim(), customizations, updatedAt: serverTimestamp(),
      };
      if (found.empty) await addDoc(collection(db, "customerCart"), { ...payload, createdAt: serverTimestamp() });
      else {
        const existingQuantity = Number(found.docs[0].data().quantity || 0);
        const mergedQuantity = Math.min(1000, Math.max(0, existingQuantity) + quantity);
        await updateDoc(doc(db, "customerCart", found.docs[0].id), {
          quantity: mergedQuantity,
          estimatedTotal: Number(selectedPricing?.price || 0) * mergedQuantity,
          customizations, eventDate, guestCount: Math.max(1, Number(guestCount) || 1),
          customizationNotes: eventDetails.trim(), city: eventCity || service.city,
          updatedAt: serverTimestamp(),
        });
      }
      setCartMessage("تم حفظ الخدمة في سلة التسوق بحسابك.");
    } catch (error) { setCartMessage(error instanceof Error ? error.message : "تعذرت إضافة الخدمة إلى السلة."); }
    finally { setSavingCart(false); }
  }

  async function toggleFavorite() {
    setCartMessage("");
    try {
      if (!service.isLive || !service.serviceId) throw new Error("يمكن حفظ الخدمات المنشورة فقط.");
      const { user, db } = await requireCustomer();
      const saved = await getDocs(query(collection(db, "customerFavorites"), where("ownerUid", "==", user.uid), where("serviceSlug", "==", service.slug)));
      if (saved.empty) {
        await addDoc(collection(db, "customerFavorites"), { ownerUid: user.uid, serviceSlug: service.slug, serviceId: service.serviceId, serviceTitle: service.title, providerName: service.provider, serviceImageUrl: service.imageUrl || "", createdAt: serverTimestamp() });
        setFavorite(true); setCartMessage("أضيفت الخدمة إلى المفضلة.");
      } else {
        await Promise.all(saved.docs.map(item => deleteDoc(doc(db, "customerFavorites", item.id))));
        setFavorite(false); setCartMessage("أزيلت الخدمة من المفضلة.");
      }
    } catch (error) { setCartMessage(error instanceof Error ? error.message : "تعذر تحديث المفضلة."); }
  }


  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setRequestError("");
    const user=firebaseAuth?.currentUser;
    if(!user){router.push("/account");return;}
    if(!service.isLive||!service.providerId||!service.providerUid||!service.serviceId||!firestore){setRequestError("هذه خدمة عرض وليست خدمة منشورة فعلية.");return;}
    try {
      const profile=await getDoc(doc(firestore,"users",user.uid));
      if(!profile.exists()||profile.data().role!=="customer"||profile.data().active!==true)throw new Error("سجّل الدخول بحساب عميل نشط لإرسال الطلب.");
      const token=await user.getIdToken();
      const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({serviceId:service.serviceId,pricingIndex:Number(pricingId),quantity,eventDate,eventTime,city:eventCity||service.city,venue:venue.trim(),guestCount:Math.max(1,Number(guestCount)||1),notes:eventDetails.trim(),customerName:customerName.trim(),customizations})});
      const result=await response.json() as {error?:string};
      if(!response.ok)throw new Error(result.error||"تعذر إنشاء الطلب.");
      setSubmitted(true);
    } catch(error) { setRequestError(error instanceof Error?error.message:"تعذر إرسال الطلب."); }
  }

  return (
    <>
      <SiteHeader />
      <main className="detail-page">
        <Container>
          <div className="breadcrumb"><Link href="/">الرئيسية</Link><span>/</span><Link href="/explore">الخدمات</Link><span>/</span><span>{service.title}</span></div>
          <div className="detail-layout">
            <section className="detail-main">
              <div className={`detail-art service-art-${service.accent}`}>
                {service.imageUrl ? <img className="detail-service-image" src={service.imageUrl} alt={service.title} /> : <><span aria-hidden="true">{service.icon}</span><small>لا توجد صورة رئيسية للخدمة</small></>}
              </div>
              {!!service.media?.length && <div className="detail-service-gallery">{service.media.map((item,index)=>item.mediaType==="video"?<video key={item.url+index} src={item.url} controls preload="metadata"/>:<img key={item.url+index} src={item.url} alt={service.title+" - صورة "+(index+1)} loading="lazy"/>)}</div>}
              <div className="detail-title-row">
                <div><span className="service-category static">{service.category}</span><h1>{service.title}</h1><p>{service.provider} <span>·</span> {service.city}</p></div>
                <div className="detail-title-actions"><button type="button" className={"detail-favorite-button" + (favorite ? " selected" : "")} onClick={() => void toggleFavorite()} aria-label={favorite ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}>♥</button><div className="detail-rating">★ {service.rating.toFixed(1)}<small>({service.reviews} تقييم)</small></div></div>
              </div>
              <section className="detail-content-block"><h2>عن الخدمة</h2><p>{service.description}</p></section>
              <section className="detail-content-block"><h2>ما الذي يميز الخدمة؟</h2><div className="tag-list">{service.tags.map((tag) => <span key={tag}>{tag}</span>)}</div></section>
              <section className="detail-content-block"><h2>خيارات التسعير</h2><p>اختر طريقة التسعير المناسبة. قد يختلف السعر النهائي حسب تفاصيل المناسبة والتجهيزات المطلوبة.</p><div className="pricing-options">
                {service.pricing.map((option) => <button type="button" key={option.id} className={pricingId === option.id ? "pricing-option chosen" : "pricing-option"} onClick={() => setPricingId(option.id)}><span className="pricing-radio" /><span className="pricing-option-copy"><strong>{option.label}</strong><small>{option.note}</small></span><span className="pricing-option-price">{option.price ? `${formatPrice(option.price)} ر.س` : "حسب الطلب"}<small>/ {option.unit}</small></span></button>)}
              </div></section>
            </section>

            <aside className="booking-panel">
              <span className="panel-kicker">السعر التقديري</span>
              <div className="detail-price">{selectedPricing?.price ? formatPrice(selectedPricing.price) : "حسب الطلب"} <small>{selectedPricing?.price ? "ر.س" : ""}</small></div>
              <p className="detail-price-unit">{selectedPricing?.price ? `لكل ${selectedPricing.unit}` : "يتم تحديد السعر بعد التواصل"}</p>
              <div className="quantity-control"><span>الكمية</span><div><button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="تقليل الكمية">−</button><strong>{quantity}</strong><button type="button" onClick={() => setQuantity((value) => Math.min(1000, value + 1))} aria-label="زيادة الكمية">+</button></div></div>
              <div className="cart-customization-fields"><strong>تفاصيل إضافية للسلة</strong><label>المدينة<input value={eventCity} onChange={event => setEventCity(event.target.value)} placeholder="مدينة تنفيذ الخدمة" /></label><label>تاريخ المناسبة<input type="date" value={eventDate} onChange={event => setEventDate(event.target.value)} /></label><label>عدد الضيوف أو الوحدات<input type="number" min="1" max="100000" value={guestCount} onChange={event => setGuestCount(event.target.value)} /></label>{(service.options || []).map(option => <label key={option.id}>{option.label}{option.type === "select" ? <select required={option.required === true} value={customizations[option.id] || ""} onChange={event => setCustomizations(current => ({...current,[option.id]:event.target.value}))}><option value="">اختر</option>{(option.choices || []).map(choice => <option key={choice} value={choice}>{choice}</option>)}</select> : option.type === "boolean" ? <input type="checkbox" checked={customizations[option.id] === "true"} onChange={event => setCustomizations(current => ({...current,[option.id]:event.target.checked ? "true" : "false"}))} /> : <input type={option.type === "number" ? "number" : "text"} required={option.required === true} min={option.min} max={option.max} value={customizations[option.id] || ""} onChange={event => setCustomizations(current => ({...current,[option.id]:event.target.value}))} />}</label>)} <label>قياسات أو متطلبات خاصة<textarea rows={2} value={eventDetails} onChange={event => setEventDetails(event.target.value)} placeholder="مثال: المقاس، اللون، مساحة الموقع، التجهيزات..." /></label></div><div className="estimate-row"><span>الإجمالي التقديري</span><strong>{selectedPricing?.price ? `${formatPrice(total)} ر.س` : "يحدد لاحقاً"}</strong></div>
              <button type="button" className="button button-outline request-button" disabled={!service.isLive || savingCart} onClick={() => void addToCart()}>{savingCart ? "جارٍ الإضافة..." : "أضف إلى السلة"}</button><button type="button" className="button button-primary request-button" disabled={!service.isLive} onClick={() => { setShowRequest(true); setSubmitted(false); }}> {service.isLive ? "اطلب عرض سعر" : "غير متاح للطلب"} </button>{cartMessage && <p className="cart-feedback" role="status">{cartMessage}</p>}
              <p className="panel-note">{service.isLive ? "سيتم حفظ الطلب في حسابك وإرساله إلى مقدم الخدمة." : "بيانات عرض قديمة؛ لا يمكن إنشاء طلب حقيقي منها."}</p>
              <div className="provider-mini"><span className="provider-avatar">{service.provider.slice(0, 1)}</span><div><strong>{service.provider}</strong><small>مقدم الخدمة</small>{service.providerId&&<Link href={"/providers/"+service.providerId} className="text-link">عرض الملف التجاري</Link>}</div></div>
            </aside>
          </div>
          {showRequest && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowRequest(false); }}><section className="request-modal" role="dialog" aria-modal="true" aria-labelledby="request-title">
            <button className="modal-close" type="button" onClick={() => setShowRequest(false)} aria-label="إغلاق">×</button>
            {submitted ? <div className="request-success"><span>✓</span><h2>تم استلام طلبك</h2><p>تم تسجيل طلب عرض السعر وإرساله إلى مقدم الخدمة.</p><button className="button button-primary" type="button" onClick={() => setShowRequest(false)}>إغلاق</button></div> : <><h2 id="request-title">طلب عرض سعر</h2><p>أكمل بيانات المناسبة لإظهار تجربة إرسال الطلب.</p><form onSubmit={submitRequest}><label>الاسم<input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="اسمك" /></label><label>تاريخ المناسبة<input required type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} /></label><label>وقت المناسبة<input required type="time" value={eventTime} onChange={event=>setEventTime(event.target.value)} /></label><label>المدينة<input required value={eventCity} onChange={event=>setEventCity(event.target.value)} /></label><label>الموقع أو القاعة<input value={venue} onChange={event=>setVenue(event.target.value)} /></label><label>عدد الضيوف<input type="number" min="1" max="100000" required value={guestCount} onChange={event=>setGuestCount(event.target.value)} /></label><label>تفاصيل إضافية<textarea value={eventDetails} onChange={(event) => setEventDetails(event.target.value)} placeholder="اكتب تفاصيل المناسبة أو المتطلبات..." rows={3} /></label><div className="request-summary"><span>الخيار المحدد: {selectedPricing?.label}</span><strong>{selectedPricing?.price ? `${formatPrice(total)} ر.س` : "السعر حسب الطلب"}</strong></div>{requestError && <p role="alert">{requestError}</p>}<button className="button button-primary request-button" type="submit">إرسال طلب عرض السعر</button></form></>}
          </section></div>}
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
