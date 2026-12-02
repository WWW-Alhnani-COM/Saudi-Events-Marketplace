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

const PROJECT_ID = "demo-saudi-events";
let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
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
