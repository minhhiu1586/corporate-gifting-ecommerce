package vn.quatangviet.backend.service.payment;

import vn.quatangviet.backend.model.dto.payment.PayOsCreateResponse;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookRequest;
import vn.quatangviet.backend.model.entity.DonHang;

public interface PaymentGateway {

    PayOsCreateResponse createPayment(DonHang order, String transactionCode);

    boolean verifyWebhookSignature(PayOsWebhookRequest webhook);
}
