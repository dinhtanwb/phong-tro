import { writeFile } from "node:fs/promises";

// Lấy phường, xã hiện hành của TP.HCM (sau sáp nhập 7/2025) rồi lưu vào dự án.
// Ứng dụng đọc file đã lưu, nên web không phụ thuộc API này lúc chạy.
const SOURCE = "https://provinces.open-api.vn/api/v2/p/79?depth=2";
const OUTPUT = "src/infrastructure/areas/hcmc-wards.json";

const response = await fetch(SOURCE, { signal: AbortSignal.timeout(30_000) });
if (!response.ok) throw new Error(`API trả về mã ${response.status}.`);
const province = (await response.json()) as { name?: unknown; wards?: { code?: unknown; name?: unknown }[] };

const wards = (province.wards ?? []).map(({ code, name }) => {
  if (typeof code !== "number" || typeof name !== "string" || !/^(Phường|Xã|Đặc khu) /.test(name.normalize("NFC"))) {
    throw new Error(`Dữ liệu lạ từ API: ${JSON.stringify({ code, name })}`);
  }
  return { code, name: name.normalize("NFC") };
});
// Không ghi đè dữ liệu tốt bằng một phản hồi thiếu.
if (province.name !== "Thành phố Hồ Chí Minh" || wards.length < 100) {
  throw new Error(`Phản hồi không đầy đủ: ${String(province.name)}, ${wards.length} đơn vị.`);
}

wards.sort((a, b) => a.code - b.code);
await writeFile(OUTPUT, `[\n${wards.map((ward) => `  ${JSON.stringify(ward)}`).join(",\n")}\n]\n`);
console.log(`Đã lưu ${wards.length} phường, xã, đặc khu vào ${OUTPUT}.`);
