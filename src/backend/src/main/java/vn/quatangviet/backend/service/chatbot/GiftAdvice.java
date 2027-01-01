package vn.quatangviet.backend.service.chatbot;

import java.util.List;
import vn.quatangviet.backend.model.dto.chatbot.ChatAnswer;

final class GiftAdvice {
    static String occasion(String value) {
        if (value == null) return null;
        return switch (ChatClassifier.normalize(value).replaceFirst("^(ngay|dip) ", "")) {
            case "tet", "tet nguyen dan" -> "Tết";
            case "noel", "giang sinh" -> "noel";
            case "trung thu" -> "mid_autumn";
            case "8/3", "quoc te phu nu" -> "womens_day";
            case "20/11", "nha giao viet nam" -> "teachers_day";
            default -> value;
        };
    }

    static String context(ChatAnswer answer, List<ChatRequest> history) {
        var data = new StringBuilder("Tiêu chí theo thứ tự: ").append(history)
                .append("\nGợi ý: ").append(answer.traLoi());
        for (int i = 0; i < answer.goiY().size(); i++) {
            var item = answer.goiY().get(i);
            data.append("\n{").append((char) ('A' + i)).append("} ")
                    .append(item.tenHopQua()).append(" tổng ").append(item.tongDuKien());
        }
        return data.toString();
    }

    static ChatAnswer render(ChatAnswer answer, String prose) {
        if (prose == null || prose.isBlank() || prose.length() > 180) return answer;
        String plain = prose.replaceAll("\\{[ABC]}", "");
        if (!plain.matches("[\\p{L}\\p{M} ,.!?]+") || ChatClassifier.normalize(plain).matches(
                ".*(http|www|voucher|giam gia|mien phi|da dat|chuyen khoan|dong tien|mat khau|lap trinh|code|nghin|trieu|cam ket|con hang|het hang).*"))
            return answer;
        if (answer.goiY().isEmpty() && !plain.contains("?")) return answer;
        for (int i = 0; i < 3; i++) {
            String token = "{" + (char) ('A' + i) + "}";
            if (!prose.contains(token)) continue;
            if (i >= answer.goiY().size()) return answer;
            prose = prose.replace(token, answer.goiY().get(i).tenHopQua());
        }
        if (!answer.goiY().isEmpty()) prose += " Giá chưa tính phí giao, in riêng và mã giảm giá.";
        return new ChatAnswer(answer.maPhien(), answer.tieuChi(), prose.strip(), answer.goiY());
    }
}
