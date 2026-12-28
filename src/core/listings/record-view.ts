import type { CurrentUser } from "../accounts/ports";
import type { ViewCounter } from "./ports";

/** Đếm một lượt xem. Chủ trọ xem tin của chính mình thì không tính. */
export const recordView = (views: ViewCounter, viewer: Pick<CurrentUser, "id"> | null, id: string) => views.add(id, viewer?.id ?? null);
