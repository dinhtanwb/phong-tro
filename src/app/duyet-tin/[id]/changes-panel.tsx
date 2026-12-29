import { compareVersions, splitChange, type ListingContent, type PreviousVersion, type SingleField } from "@/core/listings/compare-versions";
import type { ListingFee } from "@/core/listings/fees";
import type { ImageUrls } from "@/core/listings/ports";
import { feeLabels, feeUnitLabels, formatSize, formatVnd, roomTypeLabels } from "../../labels";

const fieldLabels: Record<SingleField, string> = {
  title: "Tiêu đề", monthlyRent: "Giá thuê", deposit: "Tiền cọc", houseNumber: "Số nhà", street: "Tên đường", ward: "Phường, xã", legacyArea: "Tên quận, huyện cũ",
  roomType: "Loại phòng", areaSqm: "Diện tích", bedrooms: "Số phòng ngủ", maxOccupants: "Số người tối đa", description: "Mô tả", houseRules: "Nội quy",
};

function textOf(content: ListingContent, field: SingleField): string {
  switch (field) {
    case "monthlyRent": case "deposit": return formatVnd(content[field]);
    case "roomType": return roomTypeLabels[content.roomType];
    case "areaSqm": return formatSize(content.areaSqm);
    default: return String(content[field]);
  }
}

const feeText = (fee: ListingFee | null) => (fee === null ? "" : fee.amount === 0 ? "Miễn phí" : `${formatVnd(fee.amount)}${feeUnitLabels[fee.unit]}`);

/** Những chỗ chủ trọ đã đổi so với bản mà admin đã duyệt hoặc từ chối trước đó. */
export function ChangesPanel({ previous, current, images }: { previous: PreviousVersion; current: ListingContent; images: ImageUrls }) {
  const { content, rejectionReason } = previous;
  const changes = compareVersions(content, current);
  return (
    <section aria-labelledby="thay-doi" className="mb-6 rounded-lg border border-line bg-white p-4">
      <h2 id="thay-doi" className="text-lg font-bold">Chủ trọ đã sửa</h2>
      {rejectionReason && <p className="mt-1 whitespace-pre-line break-words"><span className="font-medium">Lần trước bị từ chối vì:</span> {rejectionReason}</p>}
      {changes.isSame && <p className="mt-1 text-muted">Nội dung giống hệt bản trước.</p>}
      <dl className="mt-2 divide-y divide-line empty:hidden">
        {changes.fields.map((field) => <Row key={field} label={fieldLabels[field]} before={textOf(content, field)} after={textOf(current, field)} />)}
        {changes.fees.map(({ type, before, after }) => <Row key={type} label={feeLabels[type]} before={feeText(before)} after={feeText(after)} />)}
        <ListRow label="Tiện ích" added={changes.amenities.added.join(", ")} removed={changes.amenities.removed.join(", ")} />
        {(changes.images.added.length > 0 || changes.images.removed > 0 || changes.images.isReordered) && (<ListRow
          label="Ảnh" added={changes.images.added.length ? `${changes.images.added.length} ảnh` : ""}
          removed={changes.images.removed ? `${changes.images.removed} ảnh (đã xóa, không xem lại được)` : ""}
        >
          {changes.images.isReordered && <p>Đổi thứ tự ảnh.</p>}
          {changes.images.added.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {changes.images.added.map((key, i) => <img key={key} src={images.toPublicUrl(key)} alt={`Ảnh mới ${i + 1}`} className="size-20 rounded-md bg-line object-cover" />)}
            </div>
          )}
        </ListRow>)}
      </dl>
    </section>
  );
}

const Empty = () => <span className="text-muted">(trống)</span>;

function Row({ label, before, after }: { label: string; before: string; after: string }) {
  const { start, removed, added, end } = splitChange(before, after);
  return (
    <div className="py-3">
      <dt className="font-semibold">{label}</dt>
      <dd className="mt-1 whitespace-pre-line break-words"><span className="text-sm text-muted">Trước: </span>{before ? <>{start}<del className="bg-red-50 text-red-700">{removed}</del>{end}</> : <Empty />}</dd>
      <dd className="mt-1 whitespace-pre-line break-words"><span className="text-sm text-muted">Sau: </span>{after ? <>{start}<ins className="bg-paper font-semibold text-brand">{added}</ins>{end}</> : <Empty />}</dd>
    </div>
  );
}

function ListRow({ label, added, removed, children }: { label: string; added: string; removed: string; children?: React.ReactNode }) {
  if (!added && !removed && children === undefined) return null;
  return (
    <div className="py-3">
      <dt className="font-semibold">{label}</dt>
      <dd className="mt-1 break-words">
        {added && <p>Thêm: <span className="font-semibold text-brand">{added}</span></p>}
        {removed && <p>Bỏ: <span className="text-red-700">{removed}</span></p>}
        {children}
      </dd>
    </div>
  );
}
