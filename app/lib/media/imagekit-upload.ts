import type { User } from "firebase/auth";

type ImageKitUploadResult = { url: string; fileId: string; filePath: string; name: string };

export async function uploadProviderMedia(file: File, user: User): Promise<ImageKitUploadResult> {
  const authResponse = await fetch("/api/media/imagekit-auth", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + await user.getIdToken() },
    body: JSON.stringify({ mimeType: file.type, fileSize: file.size }),
    cache: "no-store",
  });
  const auth = await authResponse.json() as {
    token?: string; expire?: number; signature?: string; publicKey?: string; folder?: string; error?: string;
  };
  if (!authResponse.ok || !auth.token || !auth.signature || !auth.publicKey || !auth.folder || !auth.expire) {
    throw new Error(auth.error || "تعذر الحصول على تصريح رفع الوسائط.");
  }

  const form = new FormData();
  form.append("file", file);
  form.append("fileName", file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 120) || "upload");
  form.append("folder", auth.folder);
  form.append("publicKey", auth.publicKey);
  form.append("token", auth.token);
  form.append("expire", String(auth.expire));
  form.append("signature", auth.signature);
  form.append("useUniqueFileName", "true");

  const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    body: form,
  });
  const result = await response.json() as Partial<ImageKitUploadResult> & { message?: string };
  if (!response.ok || !result.url || !result.fileId || !result.filePath) {
    throw new Error(result.message || "فشل رفع الملف إلى ImageKit.");
  }
  return { url: result.url, fileId: result.fileId, filePath: result.filePath, name: result.name || file.name };
}
