import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import PostingRulesPage from "@/app/quy-dinh-dang-tin/page";
import { MIN_IMAGES } from "@/core/listings/images";

test("trang quy định nêu đúng số ảnh tối thiểu mà form đăng tin đòi", () => {
  const html = renderToStaticMarkup(PostingRulesPage());
  expect(html).toContain(`Ít nhất ${MIN_IMAGES} ảnh`);
  expect(html.match(/<h2/g)).toHaveLength(4);
});
