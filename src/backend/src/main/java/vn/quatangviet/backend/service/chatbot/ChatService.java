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
        String question = previous == null ? input.cauHoi() : "Chọn quà. " + input.cauHoi();
        ChatRequest request = classifier.classify(question);
        ShopFaq faq = ShopFaq.find(ChatClassifier.normalize(question));
        if (faq != null && faq.intent() == request.intent())
            return reply(input.maPhien(), request, faq.answer());
        return switch (request.intent()) {
            case GIFT -> suggest(merge(previous, request), user, ip);
            case DESIGN -> reply(input.maPhien(), request, "Chọn hộp cho phép cá nhân hóa để thiết kế.");
            case SHIPPING -> reply(input.maPhien(), request, "Phí giao tùy khoảng cách và số hộp.");
            case PAYMENT -> reply(input.maPhien(), request, "Quét VietQR của đơn để thanh toán.");
            case ORDER_GUIDE -> reply(input.maPhien(), request, orderHelp(question));
            case OUT_OF_SCOPE -> reply(input.maPhien(), request, "Mình chỉ tư vấn quà và cách mua hàng.");
            case UNAVAILABLE -> reply(input.maPhien(), request, "Bạn thử dùng bộ lọc quà nhé.");
        };
    }

    private String orderHelp(String question) {
        if (question.toLowerCase(java.util.Locale.ROOT).matches("(?s).*\\bh[uủ]y\\b.*"))
            return "Bạn có thể hủy trước khi shop chuẩn bị quà.";
        return "Kiểm tra giỏ, nhập nơi giao và xác nhận.";
    }

    private ChatAnswer suggest(ChatRequest gift, Long user, String ip) {
        if (gift.soLuong() == null || gift.nganSach() == null) {
            String prompt = gift.soLuong() == null ? "Bạn muốn mua bao nhiêu hộp quà?"
                    : "Tổng ngân sách của bạn là bao nhiêu?";
            return reply(guard.save(ip, user, gift), gift, prompt);
        }
        var items = catalog.recommend(user, gift.soLuong(), gift.nganSach(), gift.dipLe(),
                Boolean.TRUE.equals(gift.canLogo()), gift.doiTuongNhan() == null ? null : gift.doiTuongNhan().name());
        return new ChatAnswer(guard.save(ip, user, gift), gift, items.isEmpty()
                ? "Chưa có hộp quà phù hợp."
                : "Chưa gồm phí giao, in đặc biệt và voucher.", items);
    }

    private ChatRequest merge(ChatRequest old, ChatRequest next) {
        if (old == null) return next;
        return new ChatRequest(next.intent(), next.soLuong() == null ? old.soLuong() : next.soLuong(),
                next.nganSach() == null ? old.nganSach() : next.nganSach(),
                next.canLogo() == null ? old.canLogo() : next.canLogo(),
                next.dipLe() == null ? old.dipLe() : next.dipLe(),
                next.doiTuongNhan() == null ? old.doiTuongNhan() : next.doiTuongNhan());
    }

    private ChatAnswer reply(UUID id, ChatRequest request, String text) {
        return new ChatAnswer(id, request, text, List.of());
    }
}
