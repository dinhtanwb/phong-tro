import { MAX_RULES_LENGTH, type DraftValues } from "@/core/listings/draft";
import { Section, TextAreaField } from "./fields";

export function RulesSection({ values }: { values: DraftValues }) {
  return (
    <Section title="Nội quy">
      <TextAreaField
        label="Nội quy của phòng" name="houseRules" rows={5} maxLength={MAX_RULES_LENGTH} defaultValue={values.houseRules}
        hint="Không bắt buộc. Mỗi dòng một điều, ví dụ: Giữ yên lặng sau 22 giờ."
      />
    </Section>
  );
}
