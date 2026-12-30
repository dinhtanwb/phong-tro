import type { DraftValues } from "@/core/listings/draft";
import { Section } from "./fields";
import { MoneyField } from "./money-field";

export function PriceSection({ values }: { values: DraftValues }) {
  return (
    <Section id="phan-gia" title="Giá thuê">
      <MoneyField label="Giá thuê mỗi tháng (đồng)" name="monthlyRent" defaultValue={values.monthlyRent} hint="Chưa gồm điện, nước và phí khác. Ví dụ: 3.500.000" />
      <MoneyField label="Tiền cọc (đồng)" name="deposit" defaultValue={values.deposit} optional hint="Để trống nếu không thu cọc." />
    </Section>
  );
}
