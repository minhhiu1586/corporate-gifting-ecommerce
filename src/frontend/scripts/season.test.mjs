import assert from "node:assert/strict";
import test from "node:test";
import { featuredOccasion } from "../src/lib/season-visibility.ts";

test("Ngày thường ưu tiên quà doanh nghiệp trên trang chủ", () => {
  assert.equal(featuredOccasion(null), "default");
  assert.equal(featuredOccasion({maChienDich:0, dipLe:"tet"}), "default");
});

test("Trang chủ chọn quà theo chiến dịch đang chạy", () => {
  for (const dipLe of ["tet", "noel", "mid_autumn"]) {
    assert.equal(featuredOccasion({maChienDich:1,dipLe}), dipLe);
  }
});

test("Dùng mã giao diện khi tên dịp lễ là tiếng Việt", () => {
  assert.equal(featuredOccasion({maChienDich:2, dipLe:"Tết Nguyên Đán", khoaGiaoDien:"tet"}), "tet");
});
