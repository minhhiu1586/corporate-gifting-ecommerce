package vn.quatangviet.backend.service.payment;

import com.fasterxml.jackson.databind.JsonNode;
import vn.quatangviet.backend.model.dto.payment.PayOsCreateResponse;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookRequest;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;

import java.math.BigDecimal;
import java.time.ZonedDateTime;

public interface PaymentGateway {

    PayOsCreateResponse createPayment(DonHang order, long orderCode);

    PayOsCreateResponse createPayment(long orderCode, BigDecimal amount, String description, ZonedDateTime expiresAt);

    PaymentLinkState linkState(ThanhToan payment);

    default boolean isClosedWithoutPayment(ThanhToan payment) {
        return linkState(payment) == PaymentLinkState.CLOSED_UNPAID;
    }

    boolean verifyWebhookSignature(PayOsWebhookRequest webhook);

    boolean verifyPayOsV2Signature(JsonNode dataNode, String signature);
}
