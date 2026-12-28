package vn.quatangviet.backend.service.payment;

import com.fasterxml.jackson.databind.JsonNode;
import vn.quatangviet.backend.model.dto.payment.PayOsCreateResponse;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookRequest;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;

public interface PaymentGateway {

    PayOsCreateResponse createPayment(DonHang order);

    boolean isClosedWithoutPayment(ThanhToan payment);

    boolean verifyWebhookSignature(PayOsWebhookRequest webhook);

    boolean verifyPayOsV2Signature(JsonNode dataNode, String signature);
}
