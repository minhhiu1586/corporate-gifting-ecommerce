package vn.quatangviet.backend.service.chatbot;

import org.springframework.stereotype.Service;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.chatbot.ChatAnswer;
import vn.quatangviet.backend.model.dto.chatbot.ChatQuestion;
import vn.quatangviet.backend.service.catalog.RecommendationService;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class ChatService {
    private final ChatClassifier classifier;
    private final ChatGuard guard;
    private final RecommendationService catalog;

    public ChatService(ChatClassifier classifier, ChatGuard guard, RecommendationService catalog) {
        this.classifier = classifier;
        this.guard = guard;
        this.catalog = catalog;
    }

    public ChatAnswer ask(ChatQuestion input, Long user, String ip) {
        if (user == null && input.cauHoi().length() > 500)
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Câu hỏi tối đa 500 ký tự");
        ChatRequest previous = guard.begin(ip, user, input.maPhien(), Instant.now());
        String question = input.cauHoi();
        ChatRequest request = classifier.classify(question, previous, true, () -> guard.reserveAi(ip, user, Instant.now()));
        ShopFaq faq = ShopFaq.find(ChatClassifier.normalize(question));
        if (faq != null && faq.intent() == request.intent()) {
            return reply(input.maPhien(), request, faq.answer());
        }
        if (request.intent() == ChatIntent.GIFT) {
            return suggest(merge(previous, request), user, ip, ChatClassifier.normalize(question), guard.history(input.maPhien()));
        }
        if (request.intent() == ChatIntent.OUT_OF_SCOPE) {
            return reply(input.maPhien(), request, "Mình chỉ tư vấn quà và cách mua hàng.");
        }
        if (request.intent() == ChatIntent.UNAVAILABLE) {
            return reply(input.maPhien(), request, "Bạn thử dùng bộ lọc quà nhé.");
        }
        if (guard.reserveAi(ip, user, Instant.now())) {
            String aiAnswer = classifier.answerFaq(question);
            if (aiAnswer != null) {
                return reply(input.maPhien(), request, aiAnswer);
            }
        }
        return switch (request.intent()) {
            case DESIGN -> reply(input.maPhien(), request, "Chọn hộp cho phép cá nhân hóa để thiết kế.");
            case SHIPPING -> reply(input.maPhien(), request, "Phí giao tùy khoảng cách và số hộp.");
            case PAYMENT -> reply(input.maPhien(), request, "Quét VietQR của đơn để thanh toán.");
            case ORDER_GUIDE -> reply(input.maPhien(), request, orderHelp(question));
            default -> reply(input.maPhien(), request, "Bạn thử dùng bộ lọc quà nhé.");
        };
    }

    private String orderHelp(String question) {
        if (question.toLowerCase(java.util.Locale.ROOT).matches("(?s).*\\bh[uủ]y\\b.*"))
            return "Bạn có thể hủy trước khi shop chuẩn bị quà.";
        return "Kiểm tra giỏ, nhập nơi giao và xác nhận.";
    }

    private ChatAnswer suggest(ChatRequest gift, Long user, String ip, String text, List<ChatRequest> history) {
        String amount = GiftDialogue.unclearAmount(text);
        if (amount != null)
            return reply(guard.save(ip, user, gift, history), gift, "Ý bạn là " + amount + ".000đ phải không? Bạn ghi thêm k hoặc triệu nhé.");
        var answer = matchingGifts(gift, user, ip, text, history);
        if (!guard.reserveAi(ip, user, Instant.now())) return answer;
        String prose = classifier.advise(GiftAdvice.context(answer, guard.history(answer.maPhien())));
        return GiftAdvice.render(answer, prose);
    }

    private ChatAnswer matchingGifts(ChatRequest gift, Long user, String ip, String text, List<ChatRequest> history) {
        boolean cheap = text.contains("gia re") || text.contains("re hon");
        if (gift.soLuong() == null && (gift.nganSach() != null && !text.contains("tong ") || cheap))
            gift = new ChatRequest(gift.intent(), 1, gift.nganSach(), gift.canLogo(), gift.dipLe(), gift.doiTuongNhan(), gift.above());
        if (gift.soLuong() == null || gift.nganSach() == null && !cheap) {
            String prompt = gift.soLuong() == null ? "Bạn muốn mua bao nhiêu hộp quà?"
                    : "Tổng ngân sách của bạn là bao nhiêu?";
            return reply(guard.save(ip, user, gift, history), gift, prompt);
        }
        var items = catalog.recommend(user, gift.soLuong(), gift.nganSach() == null ? Long.MAX_VALUE : gift.nganSach(), GiftAdvice.occasion(gift.dipLe()),
                Boolean.TRUE.equals(gift.canLogo()), gift.doiTuongNhan() == null ? null : gift.doiTuongNhan().name(), cheap || gift.above(), gift.above());
        if (gift.above()) {
            String price = java.text.NumberFormat.getIntegerInstance(java.util.Locale.forLanguageTag("vi-VN")).format(gift.nganSach());
            String range = "trên " + price + "đ cho " + gift.soLuong() + " hộp";
            return new ChatAnswer(guard.save(ip, user, gift, history), gift, items.isEmpty()
                    ? "Mình chưa tìm thấy quà " + range + ". Bạn muốn đổi mức giá không?"
                    : "Với mức " + range + ", bạn xem thử các mẫu này nhé. Giá chưa gồm phí giao hàng.", items);
        }
        return new ChatAnswer(guard.save(ip, user, gift, history), gift, items.isEmpty()
                ? "Mình chưa thấy mẫu phù hợp. Bạn muốn đổi mức giá hay số hộp?"
                : "Bạn xem thử các mẫu này nhé. Giá cho " + gift.soLuong() + " hộp chưa tính phí giao, in riêng và mã giảm giá.", items);
    }

    private ChatRequest merge(ChatRequest old, ChatRequest next) {
        if (old == null) return next;
        return new ChatRequest(next.intent(), next.soLuong() == null ? old.soLuong() : next.soLuong(),
                next.nganSach() == null ? old.nganSach() : next.nganSach(),
                next.canLogo() == null ? old.canLogo() : next.canLogo(),
                next.dipLe() == null ? old.dipLe() : next.dipLe(),
                next.doiTuongNhan() == null ? old.doiTuongNhan() : next.doiTuongNhan(),
                next.nganSach() == null ? old.above() : next.above());
    }

    private ChatAnswer reply(UUID id, ChatRequest request, String text) {
        return new ChatAnswer(id, request, text, List.of());
    }
}
