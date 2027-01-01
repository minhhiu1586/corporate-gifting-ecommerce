package vn.quatangviet.backend.service.payment;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.payment.PayOsCreateResponse;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookRequest;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;

import java.math.BigDecimal;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;

@Component
public class PayOsVietQrGateway implements PaymentGateway {

    private static final String PAYOS_API_URL = "https://api-merchant.payos.vn/v2/payment-requests";

    private final HmacSignatureService hmac;
    private final String clientId;
    private final String apiKey;
    private final String checksumKey;
    private final String returnUrl;
    private final String cancelUrl;
    private final RestClient restClient;

    public PayOsVietQrGateway(
            HmacSignatureService hmac,
            @Value("${app.payos.client-id:}") String clientId,
            @Value("${app.payos.api-key:}") String apiKey,
            @Value("${app.payos.checksum-key}") String checksumKey,
            @Value("${app.payos.return-url}") String returnUrl,
            @Value("${app.payos.cancel-url}") String cancelUrl,
            RestClient.Builder builder) {
        this.hmac = hmac;
        this.clientId = clientId == null ? "" : clientId.trim();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.checksumKey = checksumKey == null ? "" : checksumKey.trim();
        this.returnUrl = returnUrl;
        this.cancelUrl = cancelUrl;
        this.restClient = builder.build();
    }

    @Override
    public PayOsCreateResponse createPayment(DonHang order, long orderCode) {
        return createPayment(orderCode, order.getTongThanhToan(),
                buildShortDescription(order.getSoDonHang()), order.hanThanhToan().atZone(ZoneId.of("Asia/Ho_Chi_Minh")));
    }

    @Override
    public PayOsCreateResponse createPayment(long orderCode, BigDecimal amount, String description, ZonedDateTime expiresAt) {
        requireConfiguration();
        try {
            return requestPayment(orderCode, paymentAmount(amount), description, expiresAt);
        } catch (RestClientException ex) {
            throw new AppException(ErrorCode.PAYMENT_UNAVAILABLE);
        }
    }

    @Override
    public PaymentLinkState linkState(ThanhToan payment) {
        requireConfiguration();
        try {
            return lookupLink(payment);
        } catch (RestClientException ex) {
            return PaymentLinkState.UNCONFIRMED;
        }
    }

    private PaymentLinkState lookupLink(ThanhToan payment) {
        JsonNode response = restClient.get()
                .uri(PAYOS_API_URL + "/{code}", payment.getMaGiaoDich())
                .header("x-client-id", clientId)
                .header("x-api-key", apiKey)
                .retrieve()
                .body(JsonNode.class);
        if (response == null || !"00".equals(response.path("code").asText())) {
            return PaymentLinkState.UNCONFIRMED;
        }
        JsonNode data = response.path("data");
        String status = data.path("status").asText();
        boolean verified = payment.getMaGiaoDich().equals(data.path("orderCode").asText())
                && "VND".equals(data.path("currency").asText("VND"))
                && data.path("amount").isNumber()
                && payment.getSoTien().compareTo(data.path("amount").decimalValue()) == 0
                && data.path("amountPaid").isNumber()
                && data.path("transactions").isArray()
                && verifyPayOsV2Signature(data, response.path("signature").asText());
        if (!verified) return PaymentLinkState.UNCONFIRMED;
        var received = data.path("amountPaid").decimalValue();
        var transactions = data.path("transactions");
        if ("PAID".equals(status) && received.signum() > 0 && received.compareTo(payment.getSoTien()) == 0
                && data.path("amountRemaining").isNumber() && data.path("amountRemaining").decimalValue().signum() == 0
                && !transactions.isEmpty()) {
            BigDecimal total = BigDecimal.ZERO;
            var references = new java.util.HashSet<String>();
            for (var entry : transactions) {
                String reference = entry.path("reference").asText("").strip();
                if (reference.isEmpty() || !references.add(reference) || !entry.path("amount").isNumber()
                        || entry.path("amount").decimalValue().signum() <= 0)
                    return PaymentLinkState.UNCONFIRMED;
                total = total.add(entry.path("amount").decimalValue());
            }
            return total.compareTo(received) == 0 ? PaymentLinkState.PAID : PaymentLinkState.UNCONFIRMED;
        }
        if (received.signum() != 0 || !transactions.isEmpty()) {
            return PaymentLinkState.UNCONFIRMED;
        }
        return switch (status) {
            case "PENDING" -> PaymentLinkState.OPEN;
            case "EXPIRED", "CANCELLED" -> PaymentLinkState.CLOSED_UNPAID;
            default -> PaymentLinkState.UNCONFIRMED;
        };
    }

    private void requireConfiguration() {
        if (clientId.isBlank() || apiKey.isBlank() || checksumKey.isBlank()
                || returnUrl.isBlank() || cancelUrl.isBlank()) {
            throw new AppException(ErrorCode.PAYMENT_UNAVAILABLE);
        }
    }

    @Override
    public boolean verifyWebhookSignature(PayOsWebhookRequest webhook) {
        requireConfiguration();
        String canonical = buildCanonicalPayload(webhook);
        return hmac.verify(canonical, webhook.signature(), checksumKey);
    }

    @Override
    public boolean verifyPayOsV2Signature(JsonNode dataNode, String signature) {
        requireConfiguration();
        if (dataNode == null || !dataNode.isObject() || signature == null || signature.isBlank()) {
            return false;
        }
        String canonical = buildPayOsV2CanonicalPayload(dataNode);
        return hmac.verify(canonical, signature.trim(), checksumKey);
    }

    public String buildPayOsV2CanonicalPayload(JsonNode dataNode) {
        Map<String, String> sorted = new TreeMap<>();
        Iterator<Map.Entry<String, JsonNode>> fields = dataNode.fields();
        while (fields.hasNext()) {
            Map.Entry<String, JsonNode> entry = fields.next();
            JsonNode value = entry.getValue();
            if (value == null || value.isNull()) {
                sorted.put(entry.getKey(), "");
            } else if (value.isValueNode()) {
                sorted.put(entry.getKey(), value.asText());
            } else {
                sorted.put(entry.getKey(), value.toString());
            }
        }
        StringBuilder sb = new StringBuilder();
        boolean first = true;
        for (Map.Entry<String, String> entry : sorted.entrySet()) {
            if (!first) {
                sb.append('&');
            }
            sb.append(entry.getKey()).append('=').append(entry.getValue());
            first = false;
        }
        return sb.toString();
    }

    public String buildCanonicalPayload(PayOsWebhookRequest webhook) {
        String amountStr = webhook.amount().stripTrailingZeros().toPlainString();
        return "amount=" + amountStr
                + "&maGiaoDich=" + webhook.maGiaoDich().trim()
                + "&soDonHang=" + webhook.soDonHang().trim()
                + "&status=" + webhook.status().trim().toUpperCase();
    }

    private PayOsCreateResponse requestPayment(long orderCode, long amount, String description, ZonedDateTime expiresAt) {
        String rawSignature = "amount=" + amount
                + "&cancelUrl=" + cancelUrl
                + "&description=" + description
                + "&orderCode=" + orderCode
                + "&returnUrl=" + returnUrl;
        String signature = hmac.sign(rawSignature, checksumKey);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("orderCode", orderCode);
        body.put("amount", amount);
        body.put("description", description);
        body.put("cancelUrl", cancelUrl);
        body.put("returnUrl", returnUrl);
        body.put("expiredAt", expiresAt.toEpochSecond());
        body.put("signature", signature);

        JsonNode response = restClient.post()
                .uri(PAYOS_API_URL)
                .header("x-client-id", clientId)
                .header("x-api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(JsonNode.class);

        if (response == null || !"00".equals(response.path("code").asText())) {
            throw new AppException(ErrorCode.PAYMENT_UNAVAILABLE);
        }

        JsonNode data = response.path("data");
        String checkoutUrl = data.path("checkoutUrl").asText("");
        String qrCode = data.path("qrCode").asText("");
        String accountName = data.path("accountName").asText("").trim();
        if (!checkoutUrl.startsWith("https://") || checkoutUrl.length() > 1024 || qrCode.isBlank()) {
            throw new AppException(ErrorCode.PAYMENT_UNAVAILABLE);
        }
        return new PayOsCreateResponse(
                checkoutUrl,
                qrCode,
                String.valueOf(orderCode),
                BigDecimal.valueOf(amount),
                accountName.isEmpty() ? null : accountName);
    }

    private long paymentAmount(BigDecimal total) {
        try {
            long amount = total.longValueExact();
            if (amount > 0) {
                return amount;
            }
        } catch (ArithmeticException ex) {
            throw new AppException(ErrorCode.ORDER_NOT_PAYABLE, "Vui lòng kiểm tra lại số tiền thanh toán");
        }
        throw new AppException(ErrorCode.ORDER_NOT_PAYABLE, "Số tiền thanh toán phải lớn hơn 0đ");
    }

    private String buildShortDescription(String orderCode) {
        String raw = "TT " + orderCode;
        return raw.length() > 25 ? raw.substring(0, 25) : raw;
    }
}
