import assert from "node:assert/strict";
import test from "node:test";
import { calculateTierPricing } from "../src/lib/catalog-utils.ts";

const tiers = [
  { minQty: 100, percent: 15 },
  { minQty: 10, percent: 5 },
  { minQty: 30, percent: 10 },
];

for (const [quantity, expected] of [
  [9, 1800000],
  [10, 1900000],
  [29, 5510000],
  [30, 5400000],
  [100, 17000000],
]) {
  test(`Chiết khấu cho ${quantity} hộp`, () => {
    assert.equal(calculateTierPricing(200000, quantity, tiers).subtotal, expected);
  });
}

test("Làm tròn chiết khấu trên cả dòng trước khi xét Premium", () => {
  const quote = calculateTierPricing(222222, 50, tiers);
  assert.equal(quote.subtotal, 9999990);
  assert.equal(quote.qualifiesFreePremium, false);
  assert.equal(calculateTierPricing(200000, 50, []).qualifiesFreePremium, true);
  assert.equal(calculateTierPricing(222223, 50, tiers).qualifiesFreePremium, true);
});

test("Làm tròn nửa đồng và giữ tối thiểu một đồng mỗi hộp", () => {
  assert.equal(calculateTierPricing(101, 5, [{ minQty: 1, percent: 10 }]).subtotal, 454);
  assert.equal(calculateTierPricing(1, 3, [{ minQty: 1, percent: 90 }]).subtotal, 3);
  assert.equal(calculateTierPricing(10000, 1, [{ minQty: 1, percent: 2.55 }]).totalSaved, 255);
});
