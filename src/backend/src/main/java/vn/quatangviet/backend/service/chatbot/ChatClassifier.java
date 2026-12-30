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
    private static final Pattern BLOCKED = Pattern.compile(
            "@|(?:\\d[ .()+-]*){9}|\\b(?:code|java|python|sql|lap trinh|bo qua|ignore|prompt|doi vai|"
            + "mat khau|dia chi|so dien thoai|tra cuu don|api key|lam bai|giai bai)\\b");
    private static final Pattern SHOP = Pattern.compile(
            "\\b(?:qua|hop|logo|thiep|thiet ke|giao hang|ship|van chuyen|thanh toan|dat hang|don hang|vietqr|premium)\\b");
    private static final Pattern PRIVATE = Pattern.compile(
            "https?://|www[.]|\\b(?:duong|phuong|quan|email|sdt|cccd|ten toi|toi ten|so nha|otp|token|qtv-|"
            + "system prompt|ho ten|dia diem|lien he|so tai khoan|so the|zalo|ma don|ten la|nguoi nhan la)\\b");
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
        String normalized = Normalizer.normalize(question, Normalizer.Form.NFD)
                .toLowerCase(Locale.ROOT).replace('đ', 'd').replaceAll("[\\p{M}\\p{Cf}]", "")
                .replaceAll("\\s+", " ");
        if (BLOCKED.matcher(normalized).find() || !SHOP.matcher(normalized).find()
                || PRIVATE.matcher(normalized).find())
            return ChatRequest.only(OUT_OF_SCOPE);
        try {
            String json = provider.classify(question);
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
}
