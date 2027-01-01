package vn.quatangviet.backend.service.chatbot;

import java.util.regex.Pattern;
import java.math.BigDecimal;
import vn.quatangviet.backend.model.entity.DoiTuongNhan;

final class GiftDialogue {
    private static final Pattern MONEY = Pattern.compile("\\b(\\d{1,8}(?:[.,]\\d{3})*|\\d{1,5}[.,]\\d{1,2})\\s*(k|nghin|ngan|trieu|tr|dong|d|vnd)\\b");
    private static final Pattern COUNT = Pattern.compile("\\b([1-9]\\d{0,5})\\s*(hop|phan|suat|set|cai)\\b");
    private static final Pattern LABEL = Pattern.compile("\\b(ban gai|ban trai|ny|nguoi yeu|sep|cap tren|doi tac|gia dinh|nhan vien|thay co|khach hang|ban be)\\b");

    private static final Pattern ABOVE = Pattern.compile("\\b(?:hon|tren|cao hon|lon hon)\\s*$");
    private static final Pattern SHORT_PRICE = Pattern.compile("^(?:neu )?(?:hon|tren|duoi) (\\d{1,3})(?: thi sao)?[?.!]*$");

    static String unclearAmount(String text) {
        var match = SHORT_PRICE.matcher(text);
        return match.matches() ? match.group(1) : null;
    }

    static ChatRequest read(String text, ChatRequest old) {
        if (text.matches(".*\\b(ship|giao hang|thanh toan|don hang|thiep|van chuyen|premium|vietqr)\\b.*")) return null;
        if (unclearAmount(text) != null) return ChatRequest.only(ChatIntent.GIFT);
        var price = MONEY.matcher(text);
        var count = COUNT.matcher(text);
        var label = LABEL.matcher(text);
        Integer quantity = count.find() ? Integer.valueOf(count.group(1)) : null;
        DoiTuongNhan recipient = label.find() ? recipient(label.group()) : null;
        boolean priced = price.find();
        boolean above = priced && ABOVE.matcher(text.substring(0, price.start())).find();
        if (!priced && quantity == null && recipient == null && !text.matches(".*\\b(tet|gia re|re hon|tim qua)\\b.*")) return null;
        if (old == null && recipient == null && quantity == null && !text.matches(".*\\b(qua|hop|san pham|mua|ngan sach|tet|sp)\\b.*")
                && !above && !(priced && price.group().equals(text))) return null;
        Long total = null;
        if (priced) {
            String number = price.group(1).replaceAll("[.,](?=\\d{3}(?:[.,]|$))", "").replace(',', '.');
            int factor = switch (price.group(2)) {
                case "trieu", "tr" -> 1000000;
                case "k", "nghin", "ngan" -> 1000;
                default -> 1;
            };
            int units = quantity != null ? quantity : old != null && old.soLuong() != null ? old.soLuong() : 1;
            boolean each = text.matches(".*(moi hop|/\\s*hop|mot hop).*");
            try {
                long amount = new BigDecimal(number).multiply(BigDecimal.valueOf(factor)).longValueExact();
                if (text.contains("duoi ")) amount--;
                if (amount <= 0 || price.find()) return ChatRequest.only(ChatIntent.UNAVAILABLE);
                total = Math.multiplyExact(amount, each ? units : 1);
            } catch (ArithmeticException ex) {
                return ChatRequest.only(ChatIntent.UNAVAILABLE);
            }
        }
        Boolean logo = text.contains("logo") ? Boolean.valueOf(!text.matches(".*khong (can )?logo.*")) : null;
        return new ChatRequest(ChatIntent.GIFT, quantity, total, logo, text.matches(".*\\btet\\b.*") ? "Tết" : null, recipient, above);
    }

    private static DoiTuongNhan recipient(String name) {
        return switch (name) {
            case "ban gai", "ban trai", "nguoi yeu", "ny" -> DoiTuongNhan.NGUOI_YEU;
            case "sep" -> DoiTuongNhan.CAP_TREN;
            default -> DoiTuongNhan.valueOf(name.replace(' ', '_').toUpperCase(java.util.Locale.ROOT));
        };
    }
}
