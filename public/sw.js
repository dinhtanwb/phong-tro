// Chỉ làm một việc: mở trang khi mất mạng thì hiện mat-mang.html. Không lưu trang hay dữ liệu nào khác,
// để không ai thấy giá cũ hoặc thông tin của người đăng nhập trước trên cùng máy.
// Sửa mat-mang.html thì tăng số ở CACHE.
const CACHE = "mat-mang-2";
const PAGE = "/mat-mang.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request(PAGE, { cache: "reload" }))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
      // Tải trang song song với lúc bật tệp này, để web không chậm đi.
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request, preloadResponse } = event;
  if (request.mode !== "navigate" || request.method !== "GET") return;
  event.respondWith(
    (async () => {
      try {
        return (await preloadResponse) ?? (await fetch(request));
      } catch {
        return (await caches.match(PAGE)) ?? Response.error();
      }
    })(),
  );
});
