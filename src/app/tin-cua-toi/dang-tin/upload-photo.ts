import type { UploadError } from "@/core/listings/upload-image";
import { shrinkImage } from "./shrink-image";

export type UploadedPhoto = { key: string; url: string };
export type PhotoError = UploadError | "failed";

export const photoErrorTexts: Record<PhotoError, string> = {
  sign_in: "Bạn cần đăng nhập lại.",
  wrong_role: "Chỉ tài khoản chủ trọ tải ảnh được.",
  too_large: "Ảnh lớn quá 4 MB.",
  not_image: "Không đọc được tệp này. Bạn dùng ảnh JPG, PNG hoặc WebP.",
  too_many: "Bạn tải quá nhiều ảnh. Thử lại sau một giờ.",
  failed: "Chưa tải lên được.",
};

export async function uploadPhoto(file: Blob): Promise<UploadedPhoto | { error: PhotoError }> {
  try {
    const image = await shrinkImage(file);
    if (!image) return { error: "not_image" };
    const response = await fetch("/api/anh", { method: "POST", body: image });
    const result: Partial<UploadedPhoto> & { error?: string } = await response.json();
    if (response.ok && result.key && result.url) return { key: result.key, url: result.url };
    return { error: result.error && result.error in photoErrorTexts ? (result.error as PhotoError) : "failed" };
  } catch {
    return { error: "failed" };
  }
}
