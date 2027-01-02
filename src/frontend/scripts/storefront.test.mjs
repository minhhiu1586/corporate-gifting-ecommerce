import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import test from "node:test";
import ts from "typescript";
import { ORDER_STATUS_FILTERS, getPaymentStatusMeta } from "../src/lib/order-status.ts";
import { loginReturnPath } from "../src/lib/login-return.ts";

test("Các tệp giao diện được nhập đúng tên, kể cả chữ hoa và chữ thường", () => {
  const source = new URL("../src/", import.meta.url);
  const files = new Set(readdirSync(source, { recursive: true }).map(path => path.replaceAll("\\", "/")));
  const missing = [];
  for (const file of files) {
    if (!/\.tsx?$/.test(file)) continue;
    const code = readFileSync(new URL(file, source), "utf8");
    const { importedFiles } = ts.preProcessFile(code, true, true);
    for (const { fileName } of importedFiles) {
      if (!fileName.startsWith("@/") && !fileName.startsWith(".")) continue;
      const path = fileName.startsWith("@/")
        ? fileName.slice(2)
        : posix.join(posix.dirname(file), fileName);
      const candidates = ["", ".ts", ".tsx", ".js", ".jsx", ".json", "/index.ts", "/index.tsx"];
      if (!candidates.some(ext => files.has(path + ext))) missing.push([file, fileName]);
    }
  }
  assert.deepEqual(missing, []);
});

test("Đăng nhập xong quay đúng trang trong cửa hàng", () => {
  for (const path of ["/orders/QTV-M13-2026-0435", "/products/hop-qua-ben-lau", "/studio", "/checkout", "/cart"]) {
    assert.equal(loginReturnPath(path), path);
  }
  for (const path of [null, "//example.org", "/orders/..", "/products/../admin", "/orders/test?pay=1"]) {
    assert.equal(loginReturnPath(path), "/");
  }
});

test("Chỉ lọc đơn theo sáu trạng thái, hoàn tiền thuộc thanh toán", () => {
  assert.deepEqual(ORDER_STATUS_FILTERS.map(option => option.value), [
    "all", "pending", "paid", "preparing", "shipping", "delivered", "cancelled"
  ]);
  assert.equal(getPaymentStatusMeta("REFUND_PENDING").label, "Chờ hoàn tiền");
});
