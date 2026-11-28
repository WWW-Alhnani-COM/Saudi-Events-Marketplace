export type PricingOption = {
  id: string;
  label: string;
  unit: string;
  price: number;
  note: string;
};

export type MarketplaceService = {
  slug: string;
  title: string;
  category: string;
  provider: string;
  city: string;
  rating: number;
  reviews: number;
  startingPrice: number;
  priceUnit: string;
  description: string;
  icon: string;
  accent: string;
  tags: string[];
  pricing: PricingOption[];
};

export const categories = [
  "الكل",
  "القاعات والاستراحات",
  "الضيافة والبوفيهات",
  "التنسيق والديكور",
  "التصوير والإنتاج",
  "الصوتيات والترفيه",
  "الهدايا والتوزيعات",
];

export const cities = ["كل المدن", "الرياض", "جدة", "مكة المكرمة", "الدمام"];

export const demoServices: MarketplaceService[] = [
  {
    slug: "royal-hall-riyadh",
    title: "قاعة ليالي الرياض",
    category: "القاعات والاستراحات",
    provider: "شركة ليالي للمناسبات",
    city: "الرياض",
    rating: 4.9,
    reviews: 128,
    startingPrice: 12000,
    priceUnit: "لليلة",
    description: "قاعة مناسبات بتصميم أنيق ومساحات مرنة لاستضافة حفلات الزواج والاحتفالات والاجتماعات الخاصة، مع خيارات تجهيز متعددة.",
    icon: "🏛️",
    accent: "sand",
    tags: ["قاعة نساء ورجال", "مواقف سيارات", "تجهيزات اختيارية"],
    pricing: [
      { id: "evening", label: "الفترة المسائية", unit: "ليلة", price: 12000, note: "تشمل القاعة والتجهيز الأساسي." },
      { id: "full", label: "حجز يوم كامل", unit: "يوم", price: 18000, note: "مرونة أكبر في وقت التجهيز." },
      { id: "custom", label: "تجهيز مخصص", unit: "طلب", price: 0, note: "السعر يحدد بعد معرفة تفاصيل المناسبة." },
    ],
  },
  {
    slug: "garden-buffet-jeddah",
    title: "بوفيه مذاق الضيافة",
    category: "الضيافة والبوفيهات",
    provider: "مذاق للضيافة",
    city: "جدة",
    rating: 4.8,
    reviews: 96,
    startingPrice: 85,
    priceUnit: "للفرد",
    description: "خدمات ضيافة وبوفيهات للمناسبات العائلية والشركات، مع قوائم متنوعة وخيارات للوجبات والمشروبات والحلويات.",
    icon: "🍽️",
    accent: "olive",
    tags: ["قوائم متنوعة", "تجهيز وتقديم", "خيارات نباتية"],
    pricing: [
      { id: "person", label: "سعر الفرد", unit: "فرد", price: 85, note: "يبدأ من 50 فرداً." },
      { id: "hundred", label: "باقة 100 فرد", unit: "باقة", price: 8000, note: "قائمة ضيافة أساسية لـ100 شخص." },
      { id: "twohundred", label: "باقة 200 فرد", unit: "باقة", price: 15000, note: "قائمة موسعة مع فريق تقديم." },
    ],
  },
  {
    slug: "floral-design-dammam",
    title: "تنسيق زهرة للمناسبات",
    category: "التنسيق والديكور",
    provider: "زهرة للتنسيق والديكور",
    city: "الدمام",
    rating: 4.7,
    reviews: 74,
    startingPrice: 2500,
    priceUnit: "للباقة",
    description: "تصميم وتنسيق الطاولات ومداخل المناسبات والورود والكوش وفق ألوان وهوية المناسبة والمساحة المطلوبة.",
    icon: "🌿",
    accent: "olive",
    tags: ["تصميم حسب الطلب", "ورود طبيعية", "تركيب وفك"],
    pricing: [
      { id: "basic", label: "باقة أساسية", unit: "باقة", price: 2500, note: "تنسيق طاولات ومدخل بسيط." },
      { id: "premium", label: "باقة متكاملة", unit: "باقة", price: 6500, note: "كوشة وورود وتنسيق طاولات." },
      { id: "meter", label: "تنسيق حسب المساحة", unit: "متر", price: 180, note: "يحدد الإجمالي وفق الأمتار والتصميم." },
    ],
  },
  {
    slug: "frame-studio-makkah",
    title: "فريم للتصوير والفعاليات",
    category: "التصوير والإنتاج",
    provider: "استوديو فريم",
    city: "مكة المكرمة",
    rating: 4.9,
    reviews: 51,
    startingPrice: 900,
    priceUnit: "للساعة",
    description: "تغطية فوتوغرافية وتصوير فيديو للمناسبات والفعاليات، مع خيارات تسليم رقمية وألبومات مطبوعة.",
    icon: "📸",
    accent: "sand",
    tags: ["تصوير فوتوغرافي", "فيديو", "تسليم رقمي"],
    pricing: [
      { id: "hour", label: "ساعة تصوير", unit: "ساعة", price: 900, note: "مصوّر واحد وتسليم رقمي." },
      { id: "half", label: "نصف يوم", unit: "نصف يوم", price: 2800, note: "تغطية حتى 5 ساعات." },
      { id: "day", label: "يوم كامل", unit: "يوم", price: 4800, note: "تغطية حتى 10 ساعات." },
    ],
  },
  {
    slug: "sound-light-riyadh",
    title: "أفق للصوت والإضاءة",
    category: "الصوتيات والترفيه",
    provider: "مؤسسة أفق للفعاليات",
    city: "الرياض",
    rating: 4.6,
    reviews: 43,
    startingPrice: 3500,
    priceUnit: "للفعالية",
    description: "تجهيز أنظمة الصوت والإضاءة والشاشات للفعاليات والمؤتمرات والحفلات مع فنيين للتشغيل.",
    icon: "🎤",
    accent: "plum",
    tags: ["أنظمة صوت", "إضاءة مسرحية", "فني تشغيل"],
    pricing: [
      { id: "basic", label: "تجهيز أساسي", unit: "فعالية", price: 3500, note: "نظام صوت وإضاءة أساسي." },
      { id: "stage", label: "تجهيز مسرح", unit: "فعالية", price: 7500, note: "صوت وإضاءة وشاشة وفني تشغيل." },
      { id: "day", label: "تأجير يومي", unit: "يوم", price: 5000, note: "تحدد المعدات وفق متطلبات الموقع." },
    ],
  },
  {
    slug: "gift-box-jeddah",
    title: "صندوق فرح للهدايا والتوزيعات",
    category: "الهدايا والتوزيعات",
    provider: "صندوق فرح",
    city: "جدة",
    rating: 4.8,
    reviews: 62,
    startingPrice: 18,
    priceUnit: "للقطعة",
    description: "تصميم هدايا وتوزيعات للمناسبات مع تخصيص الألوان والعبارات والتغليف حسب هوية المناسبة.",
    icon: "🎁",
    accent: "rose",
    tags: ["تخصيص الاسم", "تغليف فاخر", "طلبات بالجملة"],
    pricing: [
      { id: "piece", label: "سعر القطعة", unit: "قطعة", price: 18, note: "الحد الأدنى 50 قطعة." },
      { id: "hundred", label: "100 قطعة", unit: "صندوق", price: 1600, note: "تغليف موحد مع بطاقة مخصصة." },
      { id: "custom", label: "تصميم خاص", unit: "طلب", price: 0, note: "يحدد السعر حسب الخامات والكمية." },
    ],
  },
];

export function formatPrice(price: number) {
  return new Intl.NumberFormat("ar-SA").format(price);
}
