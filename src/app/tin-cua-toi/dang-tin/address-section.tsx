import type { DraftValues } from "@/core/listings/draft";
import { Section, SelectField, TextField } from "./fields";
import { StreetField } from "./street-field";
import type { Area } from "./use-area";

export function AddressSection({ values, wards, ward, area, street, onWardChange, onStreetChange }: {
  values: DraftValues; wards: string[]; ward: string; area: Area; street: string;
  onWardChange: (ward: string) => void; onStreetChange: (street: string) => void;
}) {
  const isWard = (name: string) => name.startsWith("Phường ");
  return (
    <Section id="phan-dia-chi" title="Địa chỉ">
      <SelectField label="Phường, xã, đặc khu" name="ward" defaultValue={values.ward} onChange={onWardChange} hint="Theo tên mới từ tháng 7/2025.">
        <option value="">Chọn phường, xã</option>
        <optgroup label="Phường">{wards.filter(isWard).map((name) => <option key={name}>{name}</option>)}</optgroup>
        <optgroup label="Xã, đặc khu">{wards.filter((name) => !isWard(name)).map((name) => <option key={name}>{name}</option>)}</optgroup>
      </SelectField>
      <StreetField key={ward} ward={ward} area={area} street={street} onChange={onStreetChange} />
      <TextField label="Số nhà, hẻm" name="houseNumber" defaultValue={values.houseNumber} optional hint="Nếu ghi thì ai xem tin cũng thấy. Ví dụ: 12/5" />
      <TextField label="Tên quận, huyện cũ" name="legacyArea" defaultValue={values.legacyArea} optional hint="Để người quen tên cũ dễ nhận ra. Ví dụ: Quận 10" />
    </Section>
  );
}
