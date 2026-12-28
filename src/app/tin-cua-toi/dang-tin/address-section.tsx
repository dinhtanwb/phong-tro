import type { DraftValues } from "@/core/listings/draft";
import { Section, SelectField, TextField } from "./fields";

export function AddressSection({ values, wards, streets, onWardChange }: {
  values: DraftValues; wards: string[]; streets: string[]; onWardChange: (ward: string) => void;
}) {
  const isWard = (name: string) => name.startsWith("Phường ");
  return (
    <Section title="Địa chỉ">
      <SelectField label="Phường, xã, đặc khu" name="ward" defaultValue={values.ward} onChange={onWardChange} hint="Theo tên mới từ tháng 7/2025.">
        <option value="">Chọn phường, xã</option>
        <optgroup label="Phường">{wards.filter(isWard).map((name) => <option key={name}>{name}</option>)}</optgroup>
        <optgroup label="Xã, đặc khu">{wards.filter((name) => !isWard(name)).map((name) => <option key={name}>{name}</option>)}</optgroup>
      </SelectField>
      <TextField label="Tên đường" name="street" list="goi-y-duong" defaultValue={values.street} hint="Chỉ ghi tên đường, số nhà ghi ở ô dưới. Đường không có trong gợi ý thì cứ gõ vào." />
      <datalist id="goi-y-duong">{streets.map((name) => <option key={name} value={name} />)}</datalist>
      <TextField label="Số nhà, hẻm" name="houseNumber" defaultValue={values.houseNumber} hint="Không bắt buộc. Nếu ghi thì ai xem tin cũng thấy. Ví dụ: 12/5" />
      <TextField label="Tên quận, huyện cũ" name="legacyArea" defaultValue={values.legacyArea} hint="Không bắt buộc, để người quen tên cũ dễ nhận ra. Ví dụ: Quận 10" />
    </Section>
  );
}
