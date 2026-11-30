export type TaxonomyItem = { id: string; name: string; children: { id: string; name: string }[] };

export const serviceTaxonomy: TaxonomyItem[] = [
  { id: "venues", name: "القاعات والمواقع", children: [
    { id: "wedding-halls", name: "قاعات الأفراح" }, { id: "hotels-resorts", name: "الفنادق والمنتجعات" }, { id: "farms-chalets", name: "الاستراحات والمزارع والشاليهات" }, { id: "outdoor-venues", name: "المواقع المفتوحة والحدائق" }, { id: "meeting-venues", name: "قاعات الاجتماعات" }, { id: "exhibition-venues", name: "مواقع المعارض والمؤتمرات" },
  ]},
  { id: "hospitality", name: "الضيافة والأطعمة", children: [
    { id: "catering-buffets", name: "البوفيهات وخدمات التموين" }, { id: "restaurants", name: "المطاعم والوجبات" }, { id: "coffee-tea", name: "القهوة والشاي" }, { id: "desserts", name: "الحلويات والكيك" }, { id: "food-trucks", name: "عربات الطعام" }, { id: "waiters", name: "خدمات التقديم والضيافة" },
  ]},
  { id: "decoration", name: "الديكور والتنسيق", children: [
    { id: "stage-design", name: "الكوش والمسارح" }, { id: "floral", name: "تنسيق الورود" }, { id: "tables-decor", name: "تنسيق الطاولات" }, { id: "lighting-decor", name: "الإضاءة والديكور" }, { id: "balloons", name: "البالونات" }, { id: "themed-design", name: "التصميم حسب الثيم" },
  ]},
  { id: "production", name: "التصوير والإنتاج", children: [
    { id: "photography", name: "التصوير الفوتوغرافي" }, { id: "videography", name: "تصوير الفيديو" }, { id: "cinematography", name: "الإنتاج السينمائي" }, { id: "live-streaming", name: "البث المباشر" }, { id: "editing", name: "المونتاج والتحرير" }, { id: "drone", name: "التصوير الجوي" },
  ]},
  { id: "entertainment", name: "الصوتيات والترفيه", children: [
    { id: "sound-systems", name: "أنظمة الصوت" }, { id: "screens-lighting", name: "الشاشات والإضاءة" }, { id: "djs", name: "منسقو الموسيقى" }, { id: "performers", name: "العروض الفنية والترفيهية" }, { id: "hosts", name: "مقدمو الفعاليات" }, { id: "special-effects", name: "المؤثرات الخاصة" },
  ]},
  { id: "gifts", name: "الهدايا والتوزيعات", children: [
    { id: "guest-favors", name: "توزيعات الضيوف" }, { id: "gift-boxes", name: "صناديق الهدايا" }, { id: "flowers-gifts", name: "باقات وورود" }, { id: "printing", name: "الطباعة والدعوات" }, { id: "personalized-gifts", name: "الهدايا المخصصة" },
  ]},
  { id: "planning", name: "تنظيم وإدارة المناسبات", children: [
    { id: "full-planning", name: "التنظيم الكامل" }, { id: "wedding-planners", name: "منظمو حفلات الزواج" }, { id: "corporate-planning", name: "تنظيم فعاليات الشركات" }, { id: "protocol", name: "البروتوكول والاستقبال" }, { id: "guest-management", name: "إدارة الضيوف والتسجيل" }, { id: "event-design", name: "التخطيط وإدارة المشاريع" },
  ]},
  { id: "rentals", name: "التأجير والتجهيزات", children: [
    { id: "furniture-rental", name: "تأجير الأثاث والطاولات" }, { id: "tents", name: "الخيام والمظلات" }, { id: "stages", name: "المسارح والمنصات" }, { id: "equipment", name: "المعدات والتجهيزات" }, { id: "generators", name: "المولدات والطاقة" }, { id: "portable-facilities", name: "المرافق المتنقلة" },
  ]},
  { id: "staff", name: "الكوادر والخدمات المساندة", children: [
    { id: "ushers", name: "منظمو الحشود والمشرفون" }, { id: "security", name: "الأمن والسلامة" }, { id: "cleaning", name: "النظافة" }, { id: "valet", name: "خدمة صف السيارات" }, { id: "interpreters", name: "الترجمة" }, { id: "medical", name: "الإسعافات والخدمات الطبية" },
  ]},
  { id: "transport", name: "النقل والمواصلات", children: [
    { id: "guest-transport", name: "نقل الضيوف" }, { id: "luxury-cars", name: "السيارات الفاخرة" }, { id: "buses", name: "الحافلات" }, { id: "logistics", name: "النقل اللوجستي" }, { id: "equipment-transport", name: "نقل المعدات" },
  ]},
  { id: "family-kids", name: "مناسبات الأطفال والعائلات", children: [
    { id: "kids-entertainment", name: "ترفيه الأطفال" }, { id: "play-areas", name: "مناطق الألعاب" }, { id: "kids-parties", name: "تنظيم حفلات الأطفال" }, { id: "family-activities", name: "الأنشطة العائلية" }, { id: "mascots", name: "الشخصيات الكرتونية" },
  ]},
  { id: "business-events", name: "المعارض والفعاليات والأعمال", children: [
    { id: "exhibitions", name: "المعارض" }, { id: "conferences", name: "المؤتمرات والندوات" }, { id: "trade-shows", name: "المعارض التجارية" }, { id: "product-launches", name: "إطلاق المنتجات" }, { id: "team-building", name: "فعاليات الشركات" }, { id: "festivals", name: "المهرجانات والفعاليات العامة" },
  ]},
];

export const eventTaxonomy = [
  { id: "weddings", name: "الزواج والملكة والخطوبة" },
  { id: "graduation", name: "التخرج والنجاح" },
  { id: "birthdays", name: "أعياد الميلاد" },
  { id: "engagement", name: "حفلات الخطوبة" },
  { id: "baby", name: "استقبال المواليد والسبوع" },
  { id: "family", name: "المناسبات والاجتماعات العائلية" },
  { id: "national", name: "اليوم الوطني والمناسبات الوطنية" },
  { id: "religious", name: "الأعياد والمناسبات الدينية" },
  { id: "corporate", name: "فعاليات الشركات" },
  { id: "conferences", name: "المؤتمرات والندوات" },
  { id: "exhibitions", name: "المعارض وإطلاق المنتجات" },
  { id: "festivals", name: "المهرجانات والفعاليات العامة" },
  { id: "sports", name: "الفعاليات الرياضية" },
  { id: "school", name: "الفعاليات المدرسية والجامعية" },
  { id: "charity", name: "الفعاليات الخيرية والمجتمعية" },
] as const;

export const allServiceCategories = serviceTaxonomy.flatMap((category) => [
  { id: category.id, name: category.name, parentId: null as string | null },
  ...category.children.map((child) => ({ ...child, parentId: category.id })),
]);
