import type { NextConfig } from "next";
import { imageConfig } from "./src/infrastructure/storage/image-config";

const nextConfig: NextConfig = { poweredByHeader: false, images: imageConfig(process.env.IMAGE_BASE_URL) };

export default nextConfig;
