/* eslint-disable @typescript-eslint/no-require-imports */
const { after, before, beforeEach, test } = require("node:test");\nconst assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where } = require("firebase/firestore");

const PROJECT_ID = "demo-saudi-events";
let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync(path.resolve(__dirname, "../firestore.rules"), "utf8"),
      host: "127.0.0.1",
      port: 8080,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "users/admin-1"), {
      uid: "admin-1",
      role: "admin",
      active: true,
    });
    await setDoc(doc(db, "users/admin-staff-no-finance"), {
      uid: "admin-staff-no-finance", role: "admin_staff", active: true, permissions: ["orders.manage"],
    });
    await setDoc(doc(db, "users/admin-staff-finance"), {
      uid: "admin-staff-finance", role: "admin_staff", active: true, permissions: ["finance.manage"],
    });
    await setDoc(doc(db, "users/customer-1"), {
      uid: "customer-1",
      role: "customer",
      active: true,
    });
    await setDoc(doc(db, "users/provider-1"), {
      uid: "provider-1",
      role: "provider",
      active: true,
    });
    await setDoc(doc(db, "users/provider-pending-1"), {
      uid: "provider-pending-1",
      role: "provider_pending",
      active: true,
    });
    await setDoc(doc(db, "providers/provider-1"), {
      ownerUid: "provider-1",
      status: "approved",
      active: true,
      verificationStatus: "verified",
      isVerified: true,
      email: "private@example.test",
      phone: "+966500000001",
      commercialRegisterNumber: "1010000000",
    });
    await setDoc(doc(db, "providers/other-provider"), { ownerUid: "other-provider", status: "approved", active: true, verificationStatus: "verified", isVerified: true });
    await setDoc(doc(db, "users/provider-unverified"), { uid: "provider-unverified", role: "provider", active: true });
    await setDoc(doc(db, "providers/provider-unverified"), { ownerUid: "provider-unverified", status: "approved", active: true, verificationStatus: "pending", isVerified: false });
    await setDoc(doc(db, "providers/inactive-provider"), {
      ownerUid: "inactive-provider",
      status: "approved",
      active: false,
    });
  });
});

after(async () => {
  await testEnv?.cleanup();
});

test("provider private profile is readable by its owner", async () => {
  const db = testEnv.authenticatedContext("provider-1").firestore();
  await assertSucceeds(getDoc(doc(db, "providers/provider-1")));
});

test("provider cannot change administrator-controlled category assignments", async () => {
  const db = testEnv.authenticatedContext("provider-1").firestore();
  await assertFails(updateDoc(doc(db, "providers/provider-1"), {
    categoryAssignments: [{ categoryId: "venues", categoryName: "Venues", subcategoryIds: ["wedding-halls"] }],
    categoryKeys: ["venues:wedding-halls"], categoryIds: ["venues", "wedding-halls"], updatedAt: Date.now(),
  }));
});

test("provider can update business details and publish only the sanitized public profile", async () => {
  const db = testEnv.authenticatedContext("provider-1").firestore();
  await assertSucceeds(updateDoc(doc(db, "providers/provider-1"), {
    businessName: "Updated business",
    displayName: "Provider contact",
    phone: "+966500000001",
    whatsapp: "+966500000001",
    email: "private@example.test",
    city: "Riyadh",
    serviceAreas: ["Riyadh", "Jeddah"],
    website: "https://example.test",
    socialLinks: { instagram: "https://instagram.com/example" },
    workingHours: "9 AM - 6 PM",
    portfolio: [],
    updatedAt: Date.now(),
  }));
  await assertSucceeds(setDoc(doc(db, "publicProviderProfiles/provider-1"), {
    ownerUid: "provider-1", providerId: "provider-1", isPublic: true,
    businessName: "Updated business", description: "", logoUrl: "",
    city: "Riyadh", serviceAreas: ["Riyadh"], categories: [],
    workingHours: "", website: "", socialLinks: {}, portfolio: [], updatedAt: Date.now(),
  }));
  await assertFails(setDoc(doc(db, "publicProviderProfiles/provider-1"), {
    ownerUid: "provider-1", providerId: "provider-1", isPublic: true,
    businessName: "Updated business", description: "", phone: "+966500000001",
    logoUrl: "", city: "Riyadh", serviceAreas: [], categories: [],
    workingHours: "", website: "", socialLinks: {}, portfolio: [], updatedAt: Date.now(),
  }));
});

test("provider private profile is not readable by another customer", async () => {
  const db = testEnv.authenticatedContext("customer-1").firestore();
  await assertFails(getDoc(doc(db, "providers/provider-1")));
});

test("provider private profile is not readable by an unauthenticated visitor", async () => {
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, "providers/provider-1")));
});

test("active administrator can read a private provider profile", async () => {
  const db = testEnv.authenticatedContext("admin-1").firestore();
  await assertSucceeds(getDoc(doc(db, "providers/provider-1")));
});

test("customer can read their own user record but not another user's record", async () => {
  const db = testEnv.authenticatedContext("customer-1").firestore();
  await assertSucceeds(getDoc(doc(db, "users/customer-1")));
  await assertFails(getDoc(doc(db, "users/provider-1")));
});

test("customer cannot create an order for an inactive provider", async () => {
  const db = testEnv.authenticatedContext("customer-1").firestore();
  await assertFails(setDoc(doc(db, "orders/order-inactive"), {
    customerUid: "customer-1",
    providerId: "inactive-provider",
    providerUid: "inactive-provider",
    serviceId: "service-1",
    eventType: "wedding",
    eventDate: "2027-01-01",
    eventTime: "18:00",
    city: "Riyadh",
    venue: "Venue",
    guestCount: 100,
    items: [],
    notes: "",
    status: "new",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }));
});

test("customer cannot create an order directly even for an approved provider", async () => {
  const db = testEnv.authenticatedContext("customer-1").firestore();
  await assertFails(setDoc(doc(db, "orders/order-active"), {
    customerUid: "customer-1",
    providerId: "provider-1",
    providerUid: "provider-1",
    serviceId: "service-1",
    eventType: "wedding",
    eventDate: "2027-01-01",
    eventTime: "18:00",
    city: "Riyadh",
    venue: "Venue",
    guestCount: 100,
    items: [],
    notes: "",
    status: "new",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }));
});

test("customer cannot create an order for an unverified provider", async () => {
  const db = testEnv.authenticatedContext("customer-1").firestore();
  await assertFails(setDoc(doc(db, "orders/order-unverified"), {
    customerUid: "customer-1", providerId: "provider-unverified", providerUid: "provider-unverified",
    serviceId: "service-1", eventType: "wedding", eventDate: "2027-01-01", eventTime: "18:00",
    city: "Riyadh", venue: "Venue", guestCount: 100, items: [], notes: "", status: "new",
    createdAt: Date.now(), updatedAt: Date.now(),
  }));
});

test("provider can read only orders assigned to their provider UID", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "orders/provider-order"), {
      customerUid: "customer-1", providerUid: "provider-1", providerId: "provider-1",
      status: "new", createdAt: Date.now(),
    });
    await setDoc(doc(db, "orders/other-provider-order"), {
      customerUid: "customer-1", providerUid: "other-provider", providerId: "other-provider",
      status: "new", createdAt: Date.now(),
    });
  });
  const db = testEnv.authenticatedContext("provider-1").firestore();
  const own = await getDocs(query(collection(db, "orders"), where("providerUid", "==", "provider-1")));
  assert.equal(own.size, 1);
  await assertFails(getDoc(doc(db, "orders/other-provider-order")));
});

test("customers and providers cannot directly change order lifecycle states", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "orders/locked-order"), {
      customerUid: "customer-1", providerId: "provider-1", providerUid: "provider-1",
      status: "new", createdAt: Date.now(), updatedAt: Date.now(),
    });
  });
  const customerDb = testEnv.authenticatedContext("customer-1").firestore();
  const providerDb = testEnv.authenticatedContext("provider-1").firestore();
  await assertFails(updateDoc(doc(customerDb, "orders/locked-order"), { status: "cancelled", updatedAt: Date.now() }));
  await assertFails(updateDoc(doc(providerDb, "orders/locked-order"), { status: "accepted", updatedAt: Date.now() }));
});

test("provider application must use the authenticated UID as document ID", async () => {
  const db = testEnv.authenticatedContext("provider-pending-1", {
    email: "pending@example.test",
  }).firestore();
  const application = {
    ownerUid: "provider-pending-1",
    accountType: "individual",
    businessName: "Test business",
    commercialRegisterNumber: "1010000001",
    displayName: "Test provider",
    email: "pending@example.test",
    phone: "+966500000002",
    city: "Riyadh",
    categories: ["photography"],
    documentStatus: "pending",
    businessType: "individual",
    description: "Test application",
    status: "pending",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await assertSucceeds(setDoc(
    doc(db, "providerApplications/provider-pending-1"),
    application,
  ));
  await assertFails(setDoc(
    doc(db, "providerApplications/random-document-id"),
    application,
  ));
});

test("provider can upload verification documents but cannot self-approve", async () => {
  const db = testEnv.authenticatedContext("provider-pending-1", {
    email: "pending@example.test",
  }).firestore();
  await setDoc(doc(db, "providerApplications/provider-pending-1"), {
    ownerUid: "provider-pending-1", status: "pending", documentStatus: "not_uploaded",
    displayName: "Pending provider", email: "pending@example.test",
    createdAt: Date.now(), updatedAt: Date.now(),
  });
  await assertSucceeds(updateDoc(doc(db, "providerApplications/provider-pending-1"), {
    documents: [{ type: "commercial_register", storagePath: "provider-applications/provider-pending-1/file.pdf", status: "pending" }],
    documentStatus: "uploaded", verificationStatus: "pending", updatedAt: Date.now(),
  }));
  await assertFails(updateDoc(doc(db, "providerApplications/provider-pending-1"), {
    verificationStatus: "verified", updatedAt: Date.now(),
  }));
});

test("administrator can approve a pending provider account", async () => {
  const db = testEnv.authenticatedContext("admin-1").firestore();
  await assertSucceeds(updateDoc(doc(db, "users/provider-pending-1"), {
    role: "provider",
    updatedAt: Date.now(),
  }));
});

test("administrator cannot promote a customer to provider", async () => {
  const db = testEnv.authenticatedContext("admin-1").firestore();
  await assertFails(updateDoc(doc(db, "users/customer-1"), {
    role: "provider",
    updatedAt: Date.now(),
  }));
});

test("provider can create a pending service only for their own approved provider profile", async () => {
  const db = testEnv.authenticatedContext("provider-1").firestore();
  await assertSucceeds(setDoc(doc(db, "services/provider-service-1"), {
    ownerUid: "provider-1",
    providerId: "provider-1",
    providerName: "Test provider",
    title: "Catering",
    slug: "catering",
    categoryId: "hospitality",
    category: "hospitality",
    subcategoryId: "catering-buffets",
    subcategory: "Catering and buffets",
    eventTypes: ["weddings", "corporate"],
    kind: "service",
    city: "Riyadh",
    description: "Test service",
    pricingOptions: [],
    duration: "",
    minimumQuantity: null,
    maximumQuantity: null,
    status: "pending",
    active: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }));
});

test("provider cannot create a service outside its assigned category and subcategory", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "providers/provider-scoped"), {
      ownerUid: "provider-scoped", status: "approved", active: true,
      verificationStatus: "verified", isVerified: true,
      categoryKeys: ["venues:wedding-halls"],
    });
  });
  const db = testEnv.authenticatedContext("provider-scoped").firestore();
  await assertFails(setDoc(doc(db, "services/out-of-scope-service"), {
    ownerUid: "provider-scoped", providerId: "provider-scoped", providerName: "Scoped provider",
    title: "Buffet", slug: "buffet", categoryId: "hospitality", category: "Hospitality",
    subcategoryId: "catering-buffets", subcategory: "Catering", eventTypes: ["weddings"],
    kind: "service", city: "Riyadh", description: "Test", pricingOptions: [], duration: "",
    minimumQuantity: null, maximumQuantity: null, status: "pending", active: false,
    createdAt: Date.now(), updatedAt: Date.now(),
  }));
});

test("unverified provider cannot create a service even when its account is active", async () => {
  const db = testEnv.authenticatedContext("provider-unverified").firestore();
  await assertFails(setDoc(doc(db, "services/unverified-service"), {
    ownerUid: "provider-unverified", providerId: "provider-unverified",
    providerName: "Unverified provider", title: "Catering", slug: "catering-unverified",
    categoryId: "hospitality", category: "hospitality", kind: "service", city: "Riyadh",
    description: "Test service", pricingOptions: [], duration: "", minimumQuantity: null,
    maximumQuantity: null, status: "pending", active: false, createdAt: Date.now(), updatedAt: Date.now(),
  }));
});

test("unverified provider cannot update conversations or send messages", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "orders/unverified-order"), {
      customerUid: "customer-1",
      providerId: "provider-unverified",
      providerUid: "provider-unverified",
    });
    await setDoc(doc(db, "conversations/unverified-order"), {
      participantUids: ["provider-unverified", "customer-1"],
      orderId: "unverified-order",
      lastMessage: "",
      lastMessageAt: Date.now(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  });
  const db = testEnv.authenticatedContext("provider-unverified").firestore();
  await assertFails(setDoc(doc(db, "conversations/new-unverified-order"), {
    participantUids: ["provider-unverified", "customer-1"],
    orderId: "unverified-order",
    lastMessage: "",
    lastMessageAt: Date.now(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }));
  await assertFails(updateDoc(doc(db, "conversations/unverified-order"), {
    lastMessage: "غير مصرح",
    updatedAt: Date.now(),
  }));
  await assertFails(setDoc(doc(db, "conversations/unverified-order/messages/message-1"), {
    senderUid: "provider-unverified",
    text: "غير مصرح",
    type: "text",
    createdAt: Date.now(),
  }));
});

test("quotation lifecycle is server-only", async () => {
  const customerDb = testEnv.authenticatedContext("customer-1").firestore();
  const providerDb = testEnv.authenticatedContext("provider-1").firestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "orders/owned-order"), {
      customerUid: "customer-1", providerId: "provider-1", providerUid: "provider-1",
      serviceId: "service-1", eventType: "wedding", eventDate: "2027-01-01",
      eventTime: "18:00", city: "Riyadh", venue: "Venue", guestCount: 50,
      items: [], notes: "", status: "new", createdAt: Date.now(), updatedAt: Date.now(),
    });
    await setDoc(doc(context.firestore(), "quotations/owned-quote"), {
      orderId: "owned-order", customerUid: "customer-1", providerId: "provider-1",
      providerUid: "provider-1", items: [], subtotal: 100, discount: 0, total: 100,
      notes: "", validUntil: null, status: "sent", createdAt: Date.now(), updatedAt: Date.now(),
    });
  });
  await assertFails(setDoc(doc(providerDb, "quotations/forged-quote"), {
    orderId: "owned-order", customerUid: "customer-1", providerId: "provider-1",
    providerUid: "provider-1", items: [], subtotal: 100, discount: 0, total: 100,
    notes: "", validUntil: null, status: "sent", createdAt: Date.now(), updatedAt: Date.now(),
  }));
  await assertFails(updateDoc(doc(customerDb, "quotations/owned-quote"), { status: "accepted", updatedAt: Date.now() }));
  await assertFails(updateDoc(doc(customerDb, "quotations/owned-quote"), { status: "revision_requested", customerNotes: "طلب تعديل", updatedAt: Date.now() }));
});

test("engagement records cannot be forged directly by clients", async () => {
  const db = testEnv.authenticatedContext("customer-1").firestore();
  await assertFails(setDoc(doc(db, "reviews/order-1"), {
    customerUid: "customer-1", providerId: "provider-1", serviceId: "service-1",
    orderId: "order-1", rating: 5, comment: "جيد", status: "pending", createdAt: Date.now(),
  }));
  await assertFails(setDoc(doc(db, "notifications/forged-notice"), {
    recipientUid: "customer-1", title: "مزيف", message: "إشعار مزيف",
    type: "order_status", isRead: false, createdAt: Date.now(),
  }));
  await assertFails(setDoc(doc(db, "conversations/forged-conversation"), {
    participantUids: ["customer-1", "provider-1"], orderId: "order-1",
    lastMessage: "", createdAt: Date.now(), updatedAt: Date.now(),
  }));
});

test("support ticket owners can read admin replies but cannot write replies or audit events", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "supportTickets/ticket-1"), {
      ownerUid: "customer-1", ownerRole: "customer", subject: "شكوى",
      description: "تفاصيل الشكوى", status: "in_progress", createdAt: Date.now(),
    });
    await setDoc(doc(db, "supportTickets/ticket-1/replies/reply-1"), {
      ticketId: "ticket-1", senderUid: "admin-1", senderRole: "admin",
      text: "تم استلام الشكوى", createdAt: Date.now(),
    });
    await setDoc(doc(db, "supportTicketEvents/event-1"), {
      ticketId: "ticket-1", actorUid: "admin-1", type: "status_changed",
      fromStatus: "new", toStatus: "in_progress", createdAt: Date.now(),
    });
  });
  const customerDb = testEnv.authenticatedContext("customer-1").firestore();
  const otherDb = testEnv.authenticatedContext("provider-1").firestore();
  const adminDb = testEnv.authenticatedContext("admin-1").firestore();
  await assertSucceeds(getDoc(doc(customerDb, "supportTickets/ticket-1")));
  await assertSucceeds(getDoc(doc(customerDb, "supportTickets/ticket-1/replies/reply-1")));
  await assertFails(getDoc(doc(otherDb, "supportTickets/ticket-1")));
  await assertFails(getDoc(doc(otherDb, "supportTickets/ticket-1/replies/reply-1")));
  await assertSucceeds(getDoc(doc(adminDb, "supportTicketEvents/event-1")));
  await assertFails(getDoc(doc(customerDb, "supportTicketEvents/event-1")));
  await assertFails(setDoc(doc(customerDb, "supportTickets/ticket-1/replies/forged"), {
    ticketId: "ticket-1", senderUid: "customer-1", senderRole: "customer",
    text: "رد مزيف", createdAt: Date.now(),
  }));
  await assertFails(setDoc(doc(adminDb, "supportTicketEvents/forged"), {
    ticketId: "ticket-1", actorUid: "admin-1", type: "status_changed",
  }));
  await assertFails(updateDoc(doc(adminDb, "supportTickets/ticket-1"), {
    status: "resolved", updatedAt: Date.now(),
  }));
});

test("customers cannot directly forge booking-slot reservations", async () => {
  const db = testEnv.authenticatedContext("customer-1").firestore();
  await assertFails(setDoc(doc(db, "bookingSlots/provider-1_2027-01-01_18-00"), {
    providerId: "provider-1", customerUid: "customer-1", orderId: "forged-order",
    eventDate: "2027-01-01", eventTime: "18:00", status: "new",
  }));
  await assertFails(setDoc(doc(db, "bookingSlotLocks/provider-1_2027-01-01_18-00"), {
    providerId: "provider-1", customerUid: "customer-1", orderId: "forged-order",
    eventDate: "2027-01-01", eventTime: "18:00", durationMinutes: 60, status: "new",
  }));
});

test("providers cannot directly modify server-managed availability records", async () => {
  const db = testEnv.authenticatedContext("provider-1").firestore();
  await assertFails(setDoc(doc(db, "providerAvailability/provider-1_2027-01-01"), {
    providerId: "provider-1", ownerUid: "provider-1", date: "2027-01-01",
    isAvailable: true, timeSlots: [{ start: "09:00", end: "12:00" }],
  }));
});


test("customers can save and update their own service customizations in the cart", async () => {
  const db = testEnv.authenticatedContext("customer-1").firestore();
  const entry = doc(db, "customerCart/customized-service");
  await assertSucceeds(setDoc(entry, {
    ownerUid: "customer-1", serviceId: "service-1", serviceSlug: "service-one",
    serviceTitle: "خدمة مناسبة", providerUid: "provider-1", providerName: "مقدم الخدمة",
    city: "Riyadh", pricingOptionId: "0", pricingLabel: "الباقة الأساسية",
    unit: "طلب", unitPrice: 500, quantity: 1, estimatedTotal: 500,
    eventDate: "2027-01-01", guestCount: 30, customizationNotes: "",
    customizations: { color: "gold" }, createdAt: Date.now(), updatedAt: Date.now(),
  }));
  await assertSucceeds(updateDoc(entry, {
    customizations: { color: "white" }, quantity: 2, estimatedTotal: 1000, updatedAt: Date.now(),
  }));
});


test("financial records are private to their owners and server-write-only", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "financialEntries/order-1"), {
      orderId: "order-1", customerUid: "customer-1", providerUid: "provider-1",
      grossAmount: 1000, commissionAmount: 100, providerNetAmount: 900, status: "recorded_demo",
    });
    await setDoc(doc(db, "invoices/order-1"), {
      orderId: "order-1", customerUid: "customer-1", providerUid: "provider-1",
      invoiceNumber: "DEMO-ORDER-1", status: "draft_demo",
    });
    await setDoc(doc(db, "payoutRequests/payout-1"), {
      providerUid: "provider-1", amount: 200, status: "pending_demo",
    });
    await setDoc(doc(db, "platformSettings/finance"), { commissionRateBps: 1000 });
    await setDoc(doc(db, "expenses/expense-1"), { title: "تشغيل", amount: 50, status: "recorded_demo" });
    await setDoc(doc(db, "financeAuditLogs/log-1"), { action: "finance.expense_created", actorUid: "admin-1", details: { amount: 50 } });
  });

  const customerDb = testEnv.authenticatedContext("customer-1").firestore();
  const providerDb = testEnv.authenticatedContext("provider-1").firestore();
  const otherDb = testEnv.authenticatedContext("provider-pending-1").firestore();
  const adminDb = testEnv.authenticatedContext("admin-1").firestore();
  const staffDb = testEnv.authenticatedContext("admin-staff-no-finance").firestore();
  const financeStaffDb = testEnv.authenticatedContext("admin-staff-finance").firestore();

  await assertSucceeds(getDoc(doc(customerDb, "financialEntries/order-1")));
  await assertSucceeds(getDoc(doc(customerDb, "invoices/order-1")));
  await assertFails(getDoc(doc(customerDb, "payoutRequests/payout-1")));
  await assertFails(getDoc(doc(otherDb, "financialEntries/order-1")));
  await assertFails(getDoc(doc(otherDb, "invoices/order-1")));
  await assertFails(getDoc(doc(otherDb, "payoutRequests/payout-1")));
  await assertSucceeds(getDoc(doc(providerDb, "financialEntries/order-1")));
  await assertSucceeds(getDoc(doc(providerDb, "payoutRequests/payout-1")));
  await assertSucceeds(getDoc(doc(adminDb, "platformSettings/finance")));
  await assertSucceeds(getDoc(doc(adminDb, "expenses/expense-1")));
  await assertSucceeds(getDoc(doc(financeStaffDb, "expenses/expense-1")));
  await assertSucceeds(getDoc(doc(financeStaffDb, "platformSettings/finance")));
  await assertSucceeds(getDoc(doc(financeStaffDb, "financeAuditLogs/log-1")));
  await assertFails(getDoc(doc(staffDb, "financeAuditLogs/log-1")));
  await assertFails(getDoc(doc(customerDb, "financeAuditLogs/log-1")));
  await assertFails(getDoc(doc(staffDb, "expenses/expense-1")));
  await assertFails(getDoc(doc(staffDb, "platformSettings/finance")));
  await assertFails(getDoc(doc(staffDb, "financialEntries/order-1")));
  await assertFails(getDoc(doc(customerDb, "platformSettings/finance")));

  await assertFails(setDoc(doc(customerDb, "financialEntries/forged"), { customerUid: "customer-1" }));
  await assertFails(updateDoc(doc(providerDb, "financialEntries/order-1"), { providerNetAmount: 999999 }));
  await assertFails(setDoc(doc(providerDb, "payoutRequests/forged"), { providerUid: "provider-1", amount: 100 }));
  await assertFails(updateDoc(doc(providerDb, "payoutRequests/payout-1"), { status: "approved_demo" }));
  await assertFails(setDoc(doc(adminDb, "invoices/forged"), { customerUid: "customer-1" }));
  await assertFails(setDoc(doc(adminDb, "expenses/forged"), { title: "مصروف", amount: 10 }));
  await assertFails(setDoc(doc(adminDb, "financeAuditLogs/forged"), { action: "forged" }));
  await assertFails(setDoc(doc(adminDb, "platformSettings/forged"), { commissionRateBps: 500 }));
});


test("provider can create a pending product only for their own verified provider profile", async () => {
  const db = testEnv.authenticatedContext("provider-1").firestore();
  await assertSucceeds(setDoc(doc(db, "providerProducts/provider-product-1"), {
    ownerUid: "provider-1", providerId: "provider-1", providerName: "Test provider",
    title: "Gold tableware", description: "Product description", sku: "TABLE-GOLD-01",
    category: "decor", price: 125, stock: 8, variants: [],
    status: "pending", active: false, providerPaused: false,
    createdAt: Date.now(), updatedAt: Date.now(),
  }));
  await assertFails(setDoc(doc(db, "providerProducts/forged-product"), {
    ownerUid: "customer-1", providerId: "provider-1", providerName: "Forged",
    title: "Forged product", description: "", sku: "", category: "", price: 10, stock: 1,
    variants: [], status: "pending", active: false, providerPaused: false,
    createdAt: Date.now(), updatedAt: Date.now(),
  }));
});

test("provider product owner can update inventory and pause visibility but cannot publish it", async () => {
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), "providerProducts/product-owned"), {
      ownerUid: "provider-1", providerId: "provider-1", title: "Product",
      description: "", sku: "P-1", category: "decor", price: 20, stock: 3,
      variants: [], status: "published", active: true, providerPaused: false,
      createdAt: Date.now(), updatedAt: Date.now(),
    });
  });
  const db = testEnv.authenticatedContext("provider-1").firestore();
  await assertSucceeds(updateDoc(doc(db, "providerProducts/product-owned"), {
    stock: 7, providerPaused: true, updatedAt: Date.now(),
  }));
  await assertFails(updateDoc(doc(db, "providerProducts/product-owned"), {
    status: "pending", active: false, updatedAt: Date.now(),
  }));
  await assertFails(updateDoc(doc(db, "providerProducts/product-owned"), {
    ownerUid: "customer-1", updatedAt: Date.now(),
  }));
});

test("provider can edit a legacy product by initializing its missing pause flag", async () => {
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), "providerProducts/legacy-product"), {
      ownerUid: "provider-1", providerId: "provider-1", title: "Legacy product",
      description: "", sku: "LEGACY-1", category: "decor", price: 25, stock: 4,
      variants: [], status: "pending", active: false,
      createdAt: Date.now(), updatedAt: Date.now(),
    });
  });
  const db = testEnv.authenticatedContext("provider-1").firestore();
  await assertSucceeds(updateDoc(doc(db, "providerProducts/legacy-product"), {
    title: "Updated legacy product", providerPaused: false, updatedAt: Date.now(),
  }));
});

test("pending provider can update personal account settings without changing their role", async () => {
  const db = testEnv.authenticatedContext("provider-pending-1").firestore();
  await assertSucceeds(updateDoc(doc(db, "users/provider-pending-1"), {
    displayName: "Updated provider", phone: "+966500000003", city: "Riyadh",
    notificationPreferences: { orders: false }, updatedAt: Date.now(),
  }));
  await assertFails(updateDoc(doc(db, "users/provider-pending-1"), {
    role: "provider", updatedAt: Date.now(),
  }));
});

test("public visitors can read only active published products not paused by their provider", async () => {
  await testEnv.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, "providerProducts/product-public"), {
      ownerUid: "provider-1", providerId: "provider-1", title: "Public product",
      price: 50, stock: 2, status: "published", active: true, providerPaused: false,
    });
    await setDoc(doc(db, "providerProducts/product-paused"), {
      ownerUid: "provider-1", providerId: "provider-1", title: "Paused product",
      price: 50, stock: 2, status: "published", active: true, providerPaused: true,
    });
    await setDoc(doc(db, "providerProducts/product-pending"), {
      ownerUid: "provider-1", providerId: "provider-1", title: "Pending product",
      price: 50, stock: 2, status: "pending", active: false, providerPaused: false,
    });
  });
  const db = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(db, "providerProducts/product-public")));
  await assertFails(getDoc(doc(db, "providerProducts/product-paused")));
  await assertFails(getDoc(doc(db, "providerProducts/product-pending")));
});

test("provider can delete an unpublished product but cannot delete a published product", async () => {
  await testEnv.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, "providerProducts/product-draft"), {
      ownerUid: "provider-1", providerId: "provider-1", title: "Draft",
      status: "pending", active: false,
    });
    await setDoc(doc(db, "providerProducts/product-live"), {
      ownerUid: "provider-1", providerId: "provider-1", title: "Live",
      status: "published", active: true,
    });
  });
  const db = testEnv.authenticatedContext("provider-1").firestore();
  await assertSucceeds(deleteDoc(doc(db, "providerProducts/product-draft")));
  await assertFails(deleteDoc(doc(db, "providerProducts/product-live")));
});


test("provider can read their own reviews and reply only to approved reviews", async () => {
  await testEnv.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, "reviews/review-approved"), {
      providerId: "provider-1", providerUid: "provider-1", customerUid: "customer-1",
      orderId: "order-1", rating: 5, comment: "ممتاز", status: "approved",
    });
    await setDoc(doc(db, "reviews/review-pending"), {
      providerId: "provider-1", providerUid: "provider-1", customerUid: "customer-1",
      orderId: "order-2", rating: 4, comment: "جيد", status: "pending",
    });
  });
  const providerDb = testEnv.authenticatedContext("provider-1").firestore();
  const otherProviderDb = testEnv.authenticatedContext("provider-pending-1").firestore();
  await assertSucceeds(getDoc(doc(providerDb, "reviews/review-approved")));
  await assertSucceeds(updateDoc(doc(providerDb, "reviews/review-approved"), {
    providerReply: "شكراً لثقتك بنا.", providerReplyAt: Date.now(),
  }));
  await assertFails(updateDoc(doc(providerDb, "reviews/review-pending"), {
    providerReply: "رد قبل الاعتماد", providerReplyAt: Date.now(),
  }));
  await assertFails(updateDoc(doc(providerDb, "reviews/review-approved"), {
    rating: 1, providerReply: "تعديل غير مسموح", providerReplyAt: Date.now(),
  }));
  await assertFails(getDoc(doc(otherProviderDb, "reviews/review-pending")));
});


test("provider can pause a published service without changing its moderation state", async () => {
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), "services/provider-published-service"), {
      ownerUid: "provider-1", providerId: "provider-1", title: "Published service",
      slug: "published-service", status: "published", active: true,
      categoryId: "hospitality", city: "Riyadh", description: "Service",
      pricingOptions: [], createdAt: Date.now(), updatedAt: Date.now(),
    });
  });
  const db = testEnv.authenticatedContext("provider-1").firestore();
  await assertSucceeds(updateDoc(doc(db, "services/provider-published-service"), {
    providerPaused: true, updatedAt: Date.now(),
  }));
  await assertFails(updateDoc(doc(db, "services/provider-published-service"), {
    status: "pending", active: false, providerPaused: false, updatedAt: Date.now(),
  }));
});


test("public provider profile exposes only the sanitized public document", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "publicProviderProfiles/provider-1"), {
      ownerUid: "provider-1", providerId: "provider-1", isPublic: true,
      businessName: "Public business", description: "Public description",
      logoUrl: "", city: "Riyadh", serviceAreas: ["Riyadh"],
      categories: ["Photography"], workingHours: "", website: "",
      socialLinks: {}, portfolio: [], updatedAt: Date.now(),
    });
  });
  const customerDb = testEnv.authenticatedContext("customer-1").firestore();
  const visitorDb = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(customerDb, "publicProviderProfiles/provider-1")));
  await assertSucceeds(getDoc(doc(visitorDb, "publicProviderProfiles/provider-1")));
  await assertFails(getDoc(doc(customerDb, "providers/provider-1")));
});

test("verified provider owner can save and publish their sanitized public profile", async () => {
  const ownerDb = testEnv.authenticatedContext("provider-1").firestore();
  const profile = {
    ownerUid: "provider-1", providerId: "provider-1", isPublic: false,
    businessName: "Draft business", description: "", logoUrl: "", city: "Riyadh",
    serviceAreas: [], categories: [], workingHours: "", website: "",
    socialLinks: {}, portfolio: [], updatedAt: Date.now(),
  };
  await assertSucceeds(setDoc(doc(ownerDb, "publicProviderProfiles/provider-1"), profile));
  await assertSucceeds(setDoc(doc(ownerDb, "publicProviderProfiles/provider-1"), {
    ...profile, isPublic: true,
  }));
});

test("unverified provider cannot publish a public provider profile", async () => {
  const ownerDb = testEnv.authenticatedContext("provider-unverified").firestore();
  await assertFails(setDoc(doc(ownerDb, "publicProviderProfiles/provider-unverified"), {
    ownerUid: "provider-unverified", providerId: "provider-unverified", isPublic: true,
    businessName: "Unverified business", description: "", logoUrl: "", city: "Riyadh",
    serviceAreas: [], categories: [], workingHours: "", website: "",
    socialLinks: {}, portfolio: [], updatedAt: Date.now(),
  }));
});

test("customer cannot create or modify a public provider profile", async () => {
  const customerDb = testEnv.authenticatedContext("customer-1").firestore();
  await assertFails(setDoc(doc(customerDb, "publicProviderProfiles/provider-1"), {
    ownerUid: "customer-1", providerId: "provider-1", isPublic: true,
    businessName: "Fake business", description: "", logoUrl: "", city: "Riyadh",
    serviceAreas: [], categories: [], workingHours: "", website: "",
    socialLinks: {}, portfolio: [], updatedAt: Date.now(),
  }));
});
