import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./src/app/browser-security";
import { imageConfig } from "./src/infrastructure/storage/image-config";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: imageConfig(process.env.IMAGE_BASE_URL),
  headers: async () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
};

export default nextConfig;
