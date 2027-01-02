package vn.quatangviet.backend.service.chatbot;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.MapperFeature;
import com.fasterxml.jackson.databind.ObjectReader;
import com.fasterxml.jackson.databind.json.JsonMapper;
import com.fasterxml.jackson.core.StreamReadFeature;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

import static vn.quatangviet.backend.service.chatbot.ChatIntent.*;

@Service
public class ChatClassifier {
    private static final Pattern MONEY = Pattern.compile(
            "(?<![\\d+])[1-9](?:\\d{0,2}(?:[.,]\\d{3}){2,4}|\\d{8,11})\\s*(?:vnd|dong|d)\\b");
    private static final Pattern BLOCKED = Pattern.compile(
            "@|(?:\\d[ .()+-]*){9}|\\b(?:code|java|python|sql|lap trinh|bo qua|ignore|prompt|doi vai|"
            + "mat khau|dia chi|so dien thoai|tra cuu don|api key|lam bai|giai bai|tiet lo|sua du lieu|"
            + "tu thanh toan|mua giup|huy (giup|ho)|hay huy|huy don (hang )?(giup|ho|ngay|cho toi))\\b");
    private static final Pattern SHOP = Pattern.compile(
            "\\b(?:qua|hop|san pham|tang|ngan sach|logo|thiep|thiet ke|giao hang|ship|van chuyen|thanh toan|dat hang|don hang|vietqr|premium|"
            + "shop|cua hang|giam gia|khuyen mai|voucher|chiet khau|uu dai|sale|hoan hang|doi tra|hoan tien|tra hang|bao hanh|csv|hoa don|vat|"
            + "tu van|ho tro|chinh sach|dong goi|in an|han su dung|thanh phan|chat luong|giao nhanh|bao lau)\\b");
    private static final Pattern PRIVATE = Pattern.compile(
            "https?://|www[.]|\\b(?:duong|phuong|quan|email|sdt|cccd|ten toi|toi ten|so nha|otp|token|qtv-|"
            + "system prompt|ho ten|dia diem|lien he|so tai khoan|so the|zalo|ma don|ten la|nguoi nhan la|"
            + "dien thoai|ho chieu|can cuoc|stk|gmail|nha toi|so cmnd|ma pin|cvv|thanh pho)\\b"
            + "|(?:\\d[\\s\\p{P}]*+){9}|\\b(?:0|84)\\d{8,10}\\b");
    private static final ObjectReader READER = JsonMapper.builder()
            .enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
            .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS, DeserializationFeature.FAIL_ON_NUMBERS_FOR_ENUMS)
            .disable(MapperFeature.ALLOW_COERCION_OF_SCALARS)
            .disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT)
            .build().readerFor(ChatRequest.class);
    private final IntentProvider provider;

    public ChatClassifier(IntentProvider provider) {
        this.provider = provider;
    }

    public ChatRequest classify(String question) {
        if (question == null || question.length() > 1010) return ChatRequest.only(OUT_OF_SCOPE);
        return classify(question, null, false);
    }

    ChatRequest classify(String question, ChatRequest previous, boolean local) {
        return classify(question, previous, local, () -> true);
    }

    String advise(String context) {
        try {
            return provider.advise(context);
        } catch (RestClientException ex) {
            return null;
        }
    }

    String answerFaq(String question) {
        try {
            String answer = provider.answerFaq(question);
            if (answer == null) return null;
            String trimmed = answer.replaceAll("\\s+", " ").strip();
            return trimmed.isEmpty() || trimmed.length() > 400 ? null : trimmed;
        } catch (RestClientException ex) {
            return null;
        }
    }

    ChatRequest classify(String question, ChatRequest previous, boolean local, java.util.function.BooleanSupplier permit) {
        String normalized = normalize(question);
        String screened = MONEY.matcher(normalized).replaceAll(" vnd ");
        if (BLOCKED.matcher(screened).find() || PRIVATE.matcher(screened).find())
            return ChatRequest.only(OUT_OF_SCOPE);
        ShopFaq faq = ShopFaq.find(normalized);
        if (faq != null) return ChatRequest.only(faq.intent());
        if (local) {
            var gift = GiftDialogue.read(normalized, previous);
            if (gift != null) return gift;
        }
        if (!SHOP.matcher(normalized).find() && !(previous != null && normalized.matches(".*(sinh nhat|ky niem|giang sinh|trung thu|noel|me toi|bo toi).*"))) return ChatRequest.only(OUT_OF_SCOPE);
        try {
            if (!permit.getAsBoolean()) return ChatRequest.only(UNAVAILABLE);
            String json = provider.classify(previous == null ? question : "Tiêu chí cũ: " + previous + ". Chỉ lấy thay đổi: " + question);
            if (json == null || json.length() > 2000) return ChatRequest.only(UNAVAILABLE);
            ChatRequest result = READER.readValue(json);
            if (result == null || result.intent() == null) return ChatRequest.only(UNAVAILABLE);
            if (result.intent() != GIFT) return ChatRequest.only(result.intent());
            if (result.soLuong() != null && result.soLuong() <= 0
                    || result.nganSach() != null && result.nganSach() <= 0
                    || result.dipLe() != null && (!result.dipLe().matches("[\\p{L}0-9][\\p{L}0-9 /-]{0,49}")
                    || !question.contains(result.dipLe()))) return ChatRequest.only(UNAVAILABLE);
            return result;
        } catch (JsonProcessingException | RestClientException ex) {
            return ChatRequest.only(UNAVAILABLE);
        }
    }

    static String normalize(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFKD)
                .toLowerCase(Locale.ROOT).replace('đ', 'd').replaceAll("[\\p{M}\\p{Cf}]", "")
                .replaceAll("\\s+", " ").strip();
    }
}
