export type GiftBudget = {
  total: number;
  quantity: number;
};

const amountPattern = /\b([1-9]\d{0,2}(?:[., ]\d{3}){1,2}|[1-9]\d{0,7}(?:[.,]\d{1,2})?)\s*(trieu|tr|k|nghin|ngan)?\s*(?:vnd|dong|d|₫)?(?=$|[\s,.?!/])/;
const quantityPattern = /\b([1-9]\d{0,4})\s*(?:hop|phan|suat|san pham)\b/;
const shopWords = new Set(
  "voi muc tien ngan sach kinh phi gia tam khoang duoi toi da khong qua hon den co the nao gi mua duoc nhung cac san pham mat hang loai hop qua tang phan suat nay minh toi em anh chi ban shop cho xin tu van goi y tim muon can xem them giup la thi va nhieu bao con trong dong tong moi mot cai tren cung vua phu nhi a nhe oi di".split(" ")
);

function normalize(question: string) {
  return question.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replaceAll("đ", "d").trim().replace(/\s+/g, " ");
}

function amountInVnd(match: RegExpMatchArray) {
  const [, digits, unit] = match;
  if (!unit && !/^(?:\d{5,8}|\d{1,3}(?:[., ]\d{3}){1,2})$/.test(digits)) return 0;
  const multiplier = !unit ? 1 : unit.startsWith("tr") ? 1_000_000 : 1_000;
  const value = /[., ]\d{3}$/.test(digits) ? digits.replace(/[., ]/g, "") : digits.replace(",", ".");
  return Math.round(Number(value) * multiplier);
}

export function readGiftBudget(question: string, previous?: GiftBudget): GiftBudget | null {
  const text = normalize(question);
  if (/\b(?:khong duoi\b|(?:tren|hon|tu) \d)/.test(text)) return null;
  const quantityMatch = text.match(quantityPattern);
  if (previous && quantityMatch && /^(?:con |cho |minh muon |minh can )?\d+ *(?:hop|phan|suat|san pham)(?: qua)?(?: thi sao| nhe)?[?.!]*$/.test(text)) {
    return { ...previous, quantity: Number(quantityMatch[1]) };
  }
  const priceText = text.replace(quantityPattern, " ");
  const amount = priceText.match(amountPattern);
  if (!amount || !/\b(mua|san pham|qua|hop|ngan sach|goi y)\b/.test(text)) return null;
  const remaining = priceText.replace(amount[0], " ");
  if (remaining.split(/[\s,.?!/]+/).some(word => word && !shopWords.has(word))) return null;
  const quantity = quantityMatch ? Number(quantityMatch[1]) : 1;
  const value = amountInVnd(amount);
  const ceiling = value - (/\bduoi\b/.test(text) ? 1 : 0);
  const perBox = /\b(?:moi|tren|mot)\s+(?:hop|phan|suat)\b|\/\s*hop\b/.test(text);
  const total = perBox ? ceiling * quantity : ceiling;
  if (total <= 0 || total > 10_000_000_000) return null;
  return { total, quantity };
}

export function budgetQuestion({quantity,total}: GiftBudget) {
  return `Tìm ${quantity} hộp quà với tổng ngân sách ${total.toLocaleString("vi-VN")} đồng.`;
}
