import { AwsClient } from "aws4fetch";
import type { ImageStorage } from "../../core/listings/ports";

export interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/** Giao thức S3 chuẩn: dùng được với Cloudflare R2, Supabase Storage, MinIO, AWS. Vùng chứa phải cho đọc công khai. */
export function createS3Storage({ endpoint, region, bucket, accessKeyId, secretAccessKey }: S3Config): ImageStorage {
  const client = new AwsClient({ accessKeyId, secretAccessKey, region, service: "s3", retries: 2 });
  const base = `${endpoint.replace(/\/+$/, "")}/${bucket}`;

  async function send(key: string, init: RequestInit) {
    const response = await client.fetch(`${base}/${key}`, { ...init, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`Nơi lưu ảnh trả về ${response.status} cho ${init.method}`);
  }

  return {
    // Mỗi ảnh có khóa riêng và không bao giờ bị ghi đè, nên cho trình duyệt giữ lâu.
    put: (key, bytes, type) =>
      send(key, { method: "PUT", body: bytes, headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } }),
    // S3 trả về thành công cả khi ảnh không tồn tại.
    remove: (key) => send(key, { method: "DELETE" }),
  };
}
