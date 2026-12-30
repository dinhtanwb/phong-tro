import { MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH, type DraftValues } from "@/core/listings/draft";
import { MIN_DESCRIPTION_LENGTH, MIN_TITLE_LENGTH } from "@/core/listings/draft-errors";
import { ROOM_TYPES } from "@/core/listings/types";
import { roomTypeLabels } from "../../labels";
import { Section, SelectField, TextAreaField, TextField } from "./fields";

export function BasicSection({ values }: { values: DraftValues }) {
  return (
    <Section id="phan-phong" title="Thông tin phòng">
      <TextField label="Tiêu đề" name="title" defaultValue={values.title} maxLength={MAX_TITLE_LENGTH} hint={`Ít nhất ${MIN_TITLE_LENGTH} ký tự. Ví dụ: Phòng có gác, gần Đại học Bách khoa.`} />
      <SelectField label="Loại phòng" name="roomType" defaultValue={values.roomType}>
        <option value="">Chọn loại phòng</option>
        {ROOM_TYPES.map((type) => <option key={type} value={type}>{roomTypeLabels[type]}</option>)}
      </SelectField>
      <div className="grid grid-cols-2 items-start gap-4">
        <TextField label="Diện tích (m²)" name="areaSqm" inputMode="numeric" defaultValue={values.areaSqm} />
        <TextField label="Ở tối đa (người)" name="maxOccupants" inputMode="numeric" defaultValue={values.maxOccupants} />
      </div>
      <TextField label="Số phòng ngủ" name="bedrooms" inputMode="numeric" defaultValue={values.bedrooms} hint="Phòng trọ và giường ở ghép thì ghi 1." />
      <TextAreaField label="Mô tả" name="description" rows={6} maxLength={MAX_DESCRIPTION_LENGTH} defaultValue={values.description} hint={`Ít nhất ${MIN_DESCRIPTION_LENGTH} ký tự: phòng thế nào, xung quanh có gì, ai phù hợp.`} />
    </Section>
  );
}
