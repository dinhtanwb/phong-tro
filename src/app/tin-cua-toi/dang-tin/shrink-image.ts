/** Đủ nét khi xem toàn màn hình, mà mỗi ảnh chỉ còn vài trăm KB. */
export const MAX_SIDE = 1600;
const QUALITY = 0.82;

/** Thu nhỏ cho vừa khung, giữ tỉ lệ. Không phóng to ảnh nhỏ. */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * Ảnh nào cũng được vẽ lại thành JPEG, kể cả ảnh nhỏ, vì việc này còn bỏ thông tin ẩn trong ảnh
 * như tọa độ nơi chụp. Trả về null nếu trình duyệt không đọc được tệp.
 */
export async function shrinkImage(file: Blob): Promise<Blob | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_SIDE);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    // JPEG không có nền trong suốt, không tô trắng thì chỗ trong suốt thành màu đen.
    context.fillStyle = "white";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  } finally {
    bitmap.close();
  }
}
