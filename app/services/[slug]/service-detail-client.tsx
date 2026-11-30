"use client";

import Link from "next/link";
import {useRouter} from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { addDoc, collection, doc, getDoc, serverTimestamp } from "firebase/firestore";
import { firebaseAuth, firestore } from "../../lib/firebase/client";
import type { MarketplaceService } from "../../lib/demo-services";
import { formatPrice } from "../../lib/demo-services";
import { Container } from "../../components/ui/container";
import { SiteHeader } from "../../components/site-header";
import { SiteFooter } from "../../components/site-footer";

type LiveService = MarketplaceService & { serviceId?: string; providerId?: string; providerUid?: string; isLive?: boolean };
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
  const selectedPricing = service.pricing.find((item) => item.id === pricingId) ?? service.pricing[0];
  const total = useMemo(() => selectedPricing ? selectedPricing.price * quantity : 0, [selectedPricing, quantity]);

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setRequestError("");
    const user=firebaseAuth?.currentUser;
    if(!user){router.push("/account");return;}
    if(!service.isLive||!service.providerId||!service.providerUid||!service.serviceId||!firestore){setRequestError("هذه خدمة عرض وليست خدمة منشورة فعلية.");return;}
    try {
      const profile=await getDoc(doc(firestore,"users",user.uid));
      if(!profile.exists()||profile.data().role!=="customer"||profile.data().active!==true)throw new Error("سجّل الدخول بحساب عميل نشط لإرسال الطلب.");
      await addDoc(collection(firestore,"orders"),{customerUid:user.uid,providerId:service.providerId,providerUid:service.providerUid,serviceId:service.serviceId,serviceTitle:service.title,providerName:service.provider,eventType:service.title,eventDate:eventDate||"",eventTime:eventTime||"",city:eventCity||service.city,venue:venue.trim(),guestCount:Math.max(1,Number(guestCount)||1),items:[{pricingLabel:selectedPricing?.label||"",unit:selectedPricing?.unit||"",quantity,unitPrice:selectedPricing?.price||0,total}],notes:eventDetails.trim(),status:"new",createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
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
                <span aria-hidden="true">{service.icon}</span>
                <small>صورة توضيحية تجريبية</small>
              </div>
              <div className="detail-title-row">
                <div><span className="service-category static">{service.category}</span><h1>{service.title}</h1><p>{service.provider} <span>·</span> {service.city}</p></div>
                <div className="detail-rating">★ {service.rating.toFixed(1)}<small>({service.reviews} تقييم)</small></div>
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
              <div className="estimate-row"><span>الإجمالي التقديري</span><strong>{selectedPricing?.price ? `${formatPrice(total)} ر.س` : "يحدد لاحقاً"}</strong></div>
              <button type="button" className="button button-primary request-button" disabled={!service.isLive} onClick={() => { setShowRequest(true); setSubmitted(false); }}> {service.isLive ? "اطلب عرض سعر" : "غير متاح للطلب"} </button>
              <p className="panel-note">{service.isLive ? "سيتم حفظ الطلب في حسابك وإرساله إلى مقدم الخدمة." : "بيانات عرض قديمة؛ لا يمكن إنشاء طلب حقيقي منها."}</p>
              <div className="provider-mini"><span className="provider-avatar">{service.provider.slice(0, 1)}</span><div><strong>{service.provider}</strong><small>مقدم الخدمة</small></div></div>
            </aside>
          </div>
          {showRequest && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowRequest(false); }}><section className="request-modal" role="dialog" aria-modal="true" aria-labelledby="request-title">
            <button className="modal-close" type="button" onClick={() => setShowRequest(false)} aria-label="إغلاق">×</button>
            {submitted ? <div className="request-success"><span>✓</span><h2>تم استلام طلبك</h2><p>تم تسجيل طلب عرض السعر وإرساله إلى مقدم الخدمة.</p><button className="button button-primary" type="button" onClick={() => setShowRequest(false)}>إغلاق</button></div> : <><h2 id="request-title">طلب عرض سعر</h2><p>أكمل بيانات المناسبة لإظهار تجربة إرسال الطلب.</p><form onSubmit={submitRequest}><label>الاسم<input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="اسمك" /></label><label>تاريخ المناسبة<input required type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} /></label><label>وقت المناسبة<input type="time" value={eventTime} onChange={event=>setEventTime(event.target.value)} /></label><label>المدينة<input required value={eventCity} onChange={event=>setEventCity(event.target.value)} /></label><label>الموقع أو القاعة<input value={venue} onChange={event=>setVenue(event.target.value)} /></label><label>عدد الضيوف<input type="number" min="1" max="100000" required value={guestCount} onChange={event=>setGuestCount(event.target.value)} /></label><label>تفاصيل إضافية<textarea value={eventDetails} onChange={(event) => setEventDetails(event.target.value)} placeholder="اكتب تفاصيل المناسبة أو المتطلبات..." rows={3} /></label><div className="request-summary"><span>الخيار المحدد: {selectedPricing?.label}</span><strong>{selectedPricing?.price ? `${formatPrice(total)} ر.س` : "السعر حسب الطلب"}</strong></div>{requestError && <p role="alert">{requestError}</p>}<button className="button button-primary request-button" type="submit">إرسال طلب عرض السعر</button></form></>}
          </section></div>}
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
