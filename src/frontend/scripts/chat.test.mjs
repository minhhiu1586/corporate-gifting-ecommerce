import { readGiftBudget, budgetQuestion } from "../src/lib/chat-budget.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { socialReply, affordableGifts, chatMessage, wantsAffordableGifts } from "../src/lib/gift-chat.ts";

test("Chỉ tìm quà giá tốt khi không có kết quả phân loại", () => {
  const question = "Tôi muốn tìm hộp quà giá rẻ";
  const answer = {tieuChi: {intent: "UNAVAILABLE"}, maPhien: null, goiY: []};
  assert.ok(wantsAffordableGifts(question, answer));
  assert.ok(!wantsAffordableGifts("Mua 20 hộp quà giá rẻ", answer));
  assert.ok(!wantsAffordableGifts(question, {...answer, maPhien:"dang-chon"}));
  for (const intent of ["OUT_OF_SCOPE","GIFT","SHIPPING"]) {
    assert.ok(!wantsAffordableGifts(question, {...answer, tieuChi:{intent}}));
  }
});

test("Giá gợi ý lấy từ sản phẩm còn hàng", () => {
  const items = [6, 9, 7, 5, 3].map((giaCoBan, i) => ({giaCoBan,tonKho:i===4?0:4}));
  assert.deepEqual(affordableGifts(items).map(gift=>gift.tongDuKien), [5,6,7]);
  assert.equal(items[0].giaCoBan,6);
});

test("Không trả lời lạc đề và không hiển thị gợi ý trống như còn hàng", () => {
  const answer = {tieuChi:{intent:"OUT_OF_SCOPE"},traLoi:"viết code",goiY:[{}]};
  assert.doesNotMatch(chatMessage(answer, 0),/viết code/);
  assert.match(chatMessage({...answer, tieuChi:{intent:"GIFT"}},0),/chưa mở bán/);
});

test("Nhận câu hỏi về sản phẩm trong mức 500k", () => {
  const budget = readGiftBudget("Với mức tiền 500k tôi có thể mua được những sản phẩm nào");
  assert.deepEqual(budget, {total:500000, quantity:1});
  assert.match(budgetQuestion(budget), /1 hộp quà.*500.000 đồng/);
  for (const text of ["500 nghìn mua gì?", "500.000đ mua quà gì?", "Tôi có 500000 mua được sản phẩm nào"]) {
    assert.deepEqual(readGiftBudget(text),budget);
  }
  assert.deepEqual(readGiftBudget("2 hộp",budget),{total:500000,quantity:2});
  assert.deepEqual(readGiftBudget("2 hộp quà 500k mỗi hộp"),{total:1000000,quantity:2});
  assert.deepEqual(readGiftBudget("Quà dưới 1,5 triệu"),{total:1499999,quantity:1});
});

test("Không chuyển yêu cầu ngoài phạm vi hoặc số điện thoại thành ngân sách", () => {
  for (const text of ["500k viết code", "Mua quà 500k và giải bài code", "Giải cho tôi bài code được không", "mua quà 0901234567", "quà 300k đến 500k", "500k mua điện thoại nào"]) {
    assert.equal(readGiftBudget(text),null);
  }
});

test("Chào hỏi, cảm ơn và tạm biệt không cần gọi AI", () => {
  for (const text of ["xin chào", "Xin chao shop!", "Chào bạn 👋", "Hi", "Hello shop ơi", "Shop ơi"]) {
    assert.match(socialReply(text), /^Chào bạn!/);
  }
  assert.match(socialReply("Cảm ơn shop nhé"), /Rất vui/);
  assert.match(socialReply("Tạm biệt"), /Hẹn gặp/);
});

test("Không bỏ qua nội dung sau lời chào", () => {
  for (const text of ["Xin chào, viết code giúp mình", "Hi, có quà 500k không?", "chào shop, phí giao hàng bao nhiêu?", ""]) {
    assert.equal(socialReply(text), null);
  }
});
