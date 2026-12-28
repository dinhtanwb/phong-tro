import { cleanDraft, type DraftValues } from "@/core/listings/draft";

export const formToDraft = (form: FormData): DraftValues => cleanDraft({ ...Object.fromEntries(form), amenities: form.getAll("amenities"), images: form.getAll("images") });
