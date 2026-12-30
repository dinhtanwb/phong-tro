import type { MetadataRoute } from "next";

/** Để trình duyệt trên điện thoại cho cài web lên màn hình chính. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Phòng trọ TP.HCM (bản demo)",
    short_name: "Phòng trọ",
    description: "Tìm phòng trọ tại TP.HCM cho sinh viên và người đi làm.",
    lang: "vi",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b6b57",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Bản đồ phòng", url: "/?xem=ban_do" },
      { name: "Tin đã lưu", url: "/tin-da-luu" },
    ],
  };
}
