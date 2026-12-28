import { useState } from "react";
import { findStreet } from "@/core/listings/streets";
import { FieldShell } from "./fields";
import type { Area } from "./use-area";

const OTHER = "duong-khac";

/** Chọn đường trong phường đã chọn. Danh mục còn thiếu đường, nên luôn cho tự nhập. */
export function StreetField({ ward, area: { info, isFailed }, street, onChange }: {
  ward: string; area: Area; street: string; onChange: (street: string) => void;
}) {
  const [isTyping, setIsTyping] = useState(false);
  const streets = info?.streets ?? [];
  const listed = findStreet(streets, street);
  const hasNoList = ward !== "" && (isFailed || info?.streets.length === 0);
  // Nháp cũ có đường ngoài danh mục thì mở sẵn ô tự nhập, để không mất tên đường.
  const showsInput = isTyping || hasNoList || (info !== null && street !== "" && listed === undefined);

  const choose = (value: string) => {
    setIsTyping(value === OTHER);
    onChange(value === OTHER ? "" : value);
  };

  const hint = hasNoList ? "Chưa có danh sách đường ở khu vực này, bạn tự nhập tên đường."
    : showsInput ? "Chỉ ghi tên đường, số nhà ghi ở ô dưới."
    : ward ? "Không thấy đường của bạn thì chọn “Đường khác”." : "Chọn phường, xã trước để thấy các đường ở đó.";

  return (
    <FieldShell label="Tên đường" name="street" hint={hint}>
      {(props) => (
        <>
          {!hasNoList && (
            <select
              // Khi tự nhập, ô chữ bên dưới mới là ô mang tên đường.
              {...(showsInput ? { className: props.className.replace("border-red-700", "border-line"), "aria-label": "Chọn tên đường" } : props)}
              value={showsInput ? OTHER : (listed ?? street)}
              // Cần cả hai: form vẽ lại ngay sau sự kiện input, nếu chưa lưu lựa chọn thì ô bị trả về giá trị cũ trước khi có sự kiện change.
              onInput={(event) => choose(event.currentTarget.value)}
              onChange={(event) => choose(event.currentTarget.value)}
            >
              <option value="">{!ward ? "Chọn phường, xã trước" : info ? "Chọn tên đường" : "Đang tải tên đường…"}</option>
              {street && !showsInput && !listed && <option value={street}>{street}</option>}
              {streets.length > 0 && <optgroup label={ward}>{streets.map((name) => <option key={name} value={name}>{name}</option>)}</optgroup>}
              <option value={OTHER}>Đường khác (tự nhập)</option>
            </select>
          )}
          {showsInput && (
            <input
              {...props} type="text" autoComplete="off" placeholder="Nhập tên đường" value={street}
              onChange={(event) => { setIsTyping(true); onChange(event.target.value); }}
            />
          )}
        </>
      )}
    </FieldShell>
  );
}
