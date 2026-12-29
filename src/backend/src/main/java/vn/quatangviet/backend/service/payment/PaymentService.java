package vn.quatangviet.backend.service.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.payment.PayOsCreateResponse;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookRequest;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookResponse;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;
import vn.quatangviet.backend.service.order.OrderAccessService;
import vn.quatangviet.backend.service.premium.PremiumPaymentService;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class PaymentService {

    private static final String WEBHOOK = "/api/v1/payments/payos/webhook";
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final DonHangRepository orders;
    private final ThanhToanRepository payments;
    private final MaQrLoiChucRepository qrCodes;
    private final OrderAccessService orderAccess;
    private final PaymentGateway paymentGateway;
    private final SecurityAuditService auditService;
    private final ObjectMapper objectMapper;
    private final RefundService refunds;
    private final ApplicationEventPublisher events;
    private final PremiumPaymentService premium;

    public PaymentService(
            DonHangRepository orders,
            ThanhToanRepository payments,
            MaQrLoiChucRepository qrCodes,
            OrderAccessService orderAccess,
            PaymentGateway paymentGateway,
            SecurityAuditService auditService,
            ObjectMapper objectMapper,
            RefundService refunds,
            ApplicationEventPublisher events,
            PremiumPaymentService premium) {
        this.orders = orders;
        this.payments = payments;
        this.qrCodes = qrCodes;
        this.orderAccess = orderAccess;
        this.paymentGateway = paymentGateway;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
        this.refunds = refunds;
        this.events = events;
        this.premium = premium;
    }

    @Transactional
    public PayOsCreateResponse createPayOsPayment(Long userId, String orderCode) {
        DonHang order = orderAccess.lockOwnedOrder(userId, orderCode);
        if (order.getTrangThai() == TrangThaiDon.CANCELLED) {
            String message = order.isHuyTuDong()
                    ? "Đơn đã hủy do hết hạn thanh toán"
                    : "Đơn đã hủy, không thể thanh toán";
            throw new AppException(ErrorCode.ORDER_NOT_PAYABLE, message);
        }
        if (order.getTrangThai() != TrangThaiDon.PENDING) {
            throw new AppException(ErrorCode.ORDER_NOT_PAYABLE, "Đơn hàng này đã được thanh toán");
        }
        if (!LocalDateTime.now().isBefore(order.hanThanhToan())) {
            throw new AppException(ErrorCode.PAYMENT_WINDOW_CLOSED);
        }

        PayOsCreateResponse gatewayResponse = paymentGateway.createPayment(order);

        ThanhToan payment = new ThanhToan();
        payment.setDonHang(order);
        payment.setCongThanhToan("PAYOS");
        payment.setMaGiaoDich(gatewayResponse.maGiaoDich());
        payment.setSoTien(order.getTongThanhToan());
        payment.setDonViTienTe("VND");
        payment.setMaVietQr(gatewayResponse.qrCode());
        payment.setTrangThai("PENDING");
        payment.setChuKyHmacHopLe(false);
        payments.save(payment);

        return gatewayResponse;
    }

    @Transactional(noRollbackFor = AppException.class)
    public PayOsWebhookResponse handlePayOsWebhookPayload(JsonNode payload, String clientIp) {
        if (payload == null || !payload.isObject()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, Map.of("payload", "Dữ liệu webhook không hợp lệ"));
        }
        if (payload.has("data") && payload.get("data").isObject()) {
            return handlePayOsV2Webhook(payload, clientIp);
        }
        PayOsWebhookRequest flatRequest = parseFlatWebhook(payload);
        return handlePayOsWebhook(flatRequest, clientIp);
    }

    private PayOsWebhookResponse handlePayOsV2Webhook(JsonNode payload, String clientIp) {
        JsonNode data = payload.get("data");
        String code = data.path("orderCode").asText("").trim();
        if (code.isBlank()) {
            code = data.path("paymentLinkId").asText("").trim();
        }
        if (!paymentGateway.verifyPayOsV2Signature(data, payload.path("signature").asText(""))) {
            throw invalidSignature(code, clientIp);
        }
        if (code.isBlank() || !"VND".equalsIgnoreCase(data.path("currency").asText("VND"))) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }
        boolean success = "00".equals(payload.path("code").asText())
                && payload.path("success").asBoolean(true)
                && "00".equals(data.path("code").asText());
        BigDecimal amount = parseDecimalAmount(data.get("amount"));
        if (PremiumPaymentService.isPremiumCode(code)) {
            if (!data.hasNonNull("orderCode") || !"VND".equals(data.path("currency").asText())) {
                throw new AppException(ErrorCode.VALIDATION_ERROR);
            }
            return premium.confirm(code, amount, success && payload.path("success").asBoolean(false));
        }
        return processPayment(code, null, amount, success, payload.toString(), clientIp);
    }

    @Transactional(noRollbackFor = AppException.class)
    public PayOsWebhookResponse handlePayOsWebhook(PayOsWebhookRequest webhook, String clientIp) {
        if (!paymentGateway.verifyWebhookSignature(webhook)) {
            throw invalidSignature(webhook.soDonHang(), clientIp);
        }
        boolean success = "PAID".equalsIgnoreCase(webhook.status().trim());
        return processPayment(webhook.maGiaoDich().trim(), webhook.soDonHang().trim(),
                webhook.amount(), success, objectMapper.valueToTree(webhook).toString(), clientIp);
    }

    private AppException invalidSignature(String code, String clientIp) {
        auditService.recordEvent(null, "INVALID_PAYMENT_SIGNATURE", "HIGH", WEBHOOK, clientIp,
                "Chữ ký PayOS không hợp lệ cho mã " + code);
        return new AppException(ErrorCode.INVALID_PAYMENT_SIGNATURE);
    }

    private PayOsWebhookResponse processPayment(String code, String orderNumber, BigDecimal amount,
                                               boolean success, String payload, String clientIp) {
        DonHang order = orders.lockByPaymentCode(code)
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        if (orderNumber != null && !order.getSoDonHang().equalsIgnoreCase(orderNumber)) {
            throw new AppException(ErrorCode.ORDER_NOT_FOUND);
        }
        ThanhToan payment = payments.findByMaGiaoDich(code)
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        if (amount == null || order.getTongThanhToan().compareTo(amount) != 0
                || payment.getSoTien().compareTo(amount) != 0) {
            auditService.recordEvent(order.getNguoiDung(), "PAYMENT_AMOUNT_MISMATCH", "HIGH",
                    WEBHOOK, clientIp, "Lệch số tiền thanh toán đơn " + order.getSoDonHang());
            throw new AppException(ErrorCode.PAYMENT_AMOUNT_MISMATCH);
        }

        boolean retry = success && "FAILED".equals(payment.getTrangThai());
        if ("PENDING".equals(payment.getTrangThai()) || retry) {
            payment.setChuKyHmacHopLe(true);
            payment.setDuLieuPhanHoi(payload);
            if (success) {
                confirmPayment(order, payment, clientIp);
            } else {
                payment.setTrangThai("FAILED");
                payments.save(payment);
            }
        }
        return new PayOsWebhookResponse(true, order.getSoDonHang(), order.getTrangThai().name().toLowerCase(Locale.ROOT));
    }

    private PayOsWebhookRequest parseFlatWebhook(JsonNode payload) {
        String soDonHang = payload.path("soDonHang").asText("").trim();
        String maGiaoDich = payload.path("maGiaoDich").asText("").trim();
        BigDecimal amount = parseDecimalAmount(payload.get("amount"));
        String status = payload.path("status").asText("").trim();
        String signature = payload.path("signature").asText("").trim();
        if (soDonHang.isBlank() || maGiaoDich.isBlank() || amount == null || status.isBlank() || signature.isBlank()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, Map.of("webhook", "Thiếu thông tin webhook thanh toán"));
        }
        return new PayOsWebhookRequest(soDonHang, maGiaoDich, amount, status, signature);
    }

    private BigDecimal parseDecimalAmount(JsonNode amountNode) {
        if (amountNode == null || amountNode.isNull()) {
            return null;
        }
        try {
            return new BigDecimal(amountNode.asText().trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private void confirmPayment(DonHang order, ThanhToan payment, String clientIp) {
        LocalDateTime now = LocalDateTime.now();
        payment.setThoiDiemThanhToan(now);
        if (order.getTrangThai() != TrangThaiDon.PENDING) {
            refunds.requestRefund(payment, WEBHOOK, clientIp);
            return;
        }

        payment.setTrangThai("PAID");
        if (payment.getMaXacThucPdf() == null || payment.getMaXacThucPdf().isBlank()) {
            payment.setMaXacThucPdf("INV-" + randomToken(10));
        }
        payments.save(payment);

        order.setTrangThai(TrangThaiDon.PAID);
        order.setHoaDonPdfUrl("/api/v1/orders/" + order.getSoDonHang() + "/invoice");
        orders.save(order);

        List<MaQrLoiChuc> linkedQrs = qrCodes.findByDonHang_MaDonHang(order.getMaDonHang());
        for (MaQrLoiChuc qr : linkedQrs) {
            qr.setDaKichHoat(true);
            qr.setNgayKichHoat(now);
        }
        qrCodes.saveAll(linkedQrs);

        events.publishEvent(new OrderPaid(order.getMaDonHang()));
    }

    private String randomToken(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }
}
