import type { DraftValues } from "@/core/listings/draft";
import { Section } from "./fields";

export type Choice = { code: string; name: string };

export function AmenitySection({ values, kitchens, amenities }: { values: DraftValues; kitchens: Choice[]; amenities: Choice[] }) {
  return (
    <Section title="Bếp và tiện ích">
      <Checkboxes legend="Kiểu bếp, không có bếp thì bỏ trống" choices={kitchens} selected={values.amenities} />
      <Checkboxes legend="Tiện ích có sẵn" choices={amenities} selected={values.amenities} />
    </Section>
  );
}

function Checkboxes({ legend, choices, selected }: { legend: string; choices: Choice[]; selected: string[] }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-1 grid grid-cols-2 gap-x-4">
        {choices.map(({ code, name }) => (
          <label key={code} className="flex min-h-12 cursor-pointer items-center gap-3">
            <input type="checkbox" name="amenities" value={code} defaultChecked={selected.includes(code)} className="size-5 shrink-0 accent-brand" />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
