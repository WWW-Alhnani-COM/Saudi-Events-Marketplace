/* eslint-disable @typescript-eslint/no-require-imports */
const { after, before, test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { ref, uploadBytes, getBytes, deleteObject } = require("firebase/storage");
const { doc, setDoc } = require("firebase/firestore");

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
    storage: {
      rules: fs.readFileSync(path.resolve(__dirname, "../storage.rules"), "utf8"),
      host: "127.0.0.1",
      port: 9199,
    },
  });
});

after(async () => {
  await testEnv?.cleanup();
});

test("provider can upload, read, and delete a private verification document", async () => {
  const storage = testEnv.authenticatedContext("provider-1").storage();
  const file = ref(storage, "provider-applications/provider-1/verification.pdf");
  await assertSucceeds(uploadBytes(file, new Uint8Array([1, 2, 3]), {
    contentType: "application/pdf",
  }));
  await assertSucceeds(getBytes(file));
  await assertSucceeds(deleteObject(file));
});

test("another provider cannot read or delete a private verification document", async () => {
  const ownerStorage = testEnv.authenticatedContext("provider-1").storage();
  const otherStorage = testEnv.authenticatedContext("provider-2").storage();
  const ownerFile = ref(ownerStorage, "provider-applications/provider-1/private.pdf");
  await uploadBytes(ownerFile, new Uint8Array([1, 2, 3]), { contentType: "application/pdf" });
  const otherFile = ref(otherStorage, "provider-applications/provider-1/private.pdf");
  await assertFails(getBytes(otherFile));
  await assertFails(deleteObject(otherFile));
});

test("provider cannot upload files into another provider UID folder", async () => {
  const storage = testEnv.authenticatedContext("provider-1").storage();
  const foreignFile = ref(storage, "provider-applications/provider-2/forbidden.pdf");
  await assertFails(uploadBytes(foreignFile, new Uint8Array([1, 2, 3]), {
    contentType: "application/pdf",
  }));
});

test("portfolio media is publicly readable but only its owner can upload", async () => {
  const ownerStorage = testEnv.authenticatedContext("provider-1").storage();
  const otherStorage = testEnv.authenticatedContext("provider-2").storage();
  const ownerFile = ref(ownerStorage, "provider-portfolio/provider-1/photo.png");
  await uploadBytes(ownerFile, new Uint8Array([1, 2, 3]), { contentType: "image/png" });
  const publicFile = ref(testEnv.unauthenticatedContext().storage(), "provider-portfolio/provider-1/photo.png");
  await assertSucceeds(getBytes(publicFile));
  const foreignFile = ref(otherStorage, "provider-portfolio/provider-1/other.png");
  await assertFails(uploadBytes(foreignFile, new Uint8Array([1, 2, 3]), { contentType: "image/png" }));
});


test("conversation participants can upload only to their own UID folder and cannot delete another participant's attachment", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "conversations/conversation-ownership-test"), {
      participantUids: ["provider-1", "customer-1"],
    });
  });

  const providerStorage = testEnv.authenticatedContext("provider-1").storage();
  const customerStorage = testEnv.authenticatedContext("customer-1").storage();

  const customerAttachment = ref(customerStorage, "conversation-attachments/conversation-ownership-test/customer-1/customer.txt");
  await assertSucceeds(uploadBytes(customerAttachment, new Uint8Array([1, 2, 3]), {
    contentType: "text/plain",
  }));

  const forgedProviderPath = ref(providerStorage, "conversation-attachments/conversation-ownership-test/customer-1/forged.txt");
  await assertFails(uploadBytes(forgedProviderPath, new Uint8Array([1, 2, 3]), {
    contentType: "text/plain",
  }));

  const customerFileViewedByProvider = ref(providerStorage, "conversation-attachments/conversation-ownership-test/customer-1/customer.txt");
  await assertSucceeds(getBytes(customerFileViewedByProvider));
  await assertFails(deleteObject(customerFileViewedByProvider));

  await assertSucceeds(deleteObject(customerAttachment));
});

test("conversation participant can upload and delete their own attachment", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "conversations/conversation-owner-write-test"), {
      participantUids: ["provider-1", "customer-1"],
    });
  });

  const providerStorage = testEnv.authenticatedContext("provider-1").storage();
  const providerAttachment = ref(providerStorage, "conversation-attachments/conversation-owner-write-test/provider-1/own.txt");
  await assertSucceeds(uploadBytes(providerAttachment, new Uint8Array([1, 2, 3]), {
    contentType: "text/plain",
  }));
  await assertSucceeds(deleteObject(providerAttachment));
});
