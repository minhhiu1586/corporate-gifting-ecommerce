package vn.quatangviet.backend.service.payment;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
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
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.order.OrderService;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class PaymentService {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final DonHangRepository orders;
    private final ThanhToanRepository payments;
    private final MaQrLoiChucRepository qrCodes;
    private final OrderService orderService;
    private final PaymentGateway paymentGateway;
    private final SecurityAuditService auditService;
    private final ObjectMapper objectMapper;
    private final InvoicePdfService invoicePdfService;
    private final BrevoEmailService emailService;

    public PaymentService(
            DonHangRepository orders,
            ThanhToanRepository payments,
            MaQrLoiChucRepository qrCodes,
            OrderService orderService,
            PaymentGateway paymentGateway,
            SecurityAuditService auditService,
            ObjectMapper objectMapper) {
        this(orders, payments, qrCodes, orderService, paymentGateway, auditService, objectMapper, null, null);
    }

    @Autowired
    public PaymentService(
            DonHangRepository orders,
            ThanhToanRepository payments,
            MaQrLoiChucRepository qrCodes,
            OrderService orderService,
            PaymentGateway paymentGateway,
            SecurityAuditService auditService,
            ObjectMapper objectMapper,
            InvoicePdfService invoicePdfService,
            BrevoEmailService emailService) {
        this.orders = orders;
        this.payments = payments;
        this.qrCodes = qrCodes;
        this.orderService = orderService;
        this.paymentGateway = paymentGateway;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
        this.invoicePdfService = invoicePdfService;
        this.emailService = emailService;
    }

    @Transactional
    public PayOsCreateResponse createPayOsPayment(Long userId, String orderCode) {
        DonHang order = orderService.loadOwnedOrder(userId, orderCode);
        if (order.getTrangThai() != TrangThaiDon.PENDING) {
            throw new AppException(ErrorCode.ORDER_NOT_PAYABLE);
        }

        String transactionCode = "PAYOS-" + order.getSoDonHang() + "-" + randomToken(6);
        PayOsCreateResponse gatewayResponse = paymentGateway.createPayment(order, transactionCode);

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
        String signature = payload.path("signature").asText("");
        String orderCodeStr = data.path("orderCode").asText("").trim();

        if (!paymentGateway.verifyPayOsV2Signature(data, signature)) {
            auditService.recordEvent(
                    null,
                    "INVALID_PAYMENT_SIGNATURE",
                    "HIGH",
                    "/api/v1/payments/payos/webhook",
                    clientIp,
                    "Chữ ký HMAC PayOS v2 không hợp lệ cho mã giao dịch " + orderCodeStr
            );
            throw new AppException(ErrorCode.INVALID_PAYMENT_SIGNATURE);
        }

        String paymentLinkId = data.path("paymentLinkId").asText("").trim();
        ThanhToan payment = findPaymentForV2(orderCodeStr, paymentLinkId)
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        DonHang order = payment.getDonHang();

        BigDecimal amount = parseDecimalAmount(data.get("amount"));
        if (amount == null || order.getTongThanhToan().compareTo(amount) != 0) {
            auditService.recordEvent(
                    order.getNguoiDung(),
                    "INVALID_PAYMENT_SIGNATURE",
                    "HIGH",
                    "/api/v1/payments/payos/webhook",
                    clientIp,
                    "Lệch số tiền thanh toán đơn " + order.getSoDonHang()
            );
            throw new AppException(ErrorCode.PAYMENT_AMOUNT_MISMATCH);
        }

        if (isAlreadyPaidOrProgressed(order.getTrangThai())) {
            return new PayOsWebhookResponse(
                    true,
                    order.getSoDonHang(),
                    order.getTrangThai().name().toLowerCase(Locale.ROOT)
            );
        }

        boolean isSuccess = "00".equals(payload.path("code").asText(""))
                && payload.path("success").asBoolean(true)
                && "00".equals(data.path("code").asText("00"));

        payment.setChuKyHmacHopLe(true);
        payment.setDuLieuPhanHoi(payload.toString());
        if (isSuccess) {
            markOrderAndPaymentPaid(order, payment);
        } else {
            payment.setTrangThai("FAILED");
            payments.save(payment);
        }

        return new PayOsWebhookResponse(
                true,
                order.getSoDonHang(),
                order.getTrangThai().name().toLowerCase(Locale.ROOT)
        );
    }

    private java.util.Optional<ThanhToan> findPaymentForV2(String orderCodeStr, String paymentLinkId) {
        if (!orderCodeStr.isBlank()) {
            java.util.Optional<ThanhToan> byOrderCode = payments.findByMaGiaoDichIgnoreCase(orderCodeStr);
            if (byOrderCode.isPresent()) {
                return byOrderCode;
            }
        }
        if (!paymentLinkId.isBlank()) {
            return payments.findByMaGiaoDichIgnoreCase(paymentLinkId);
        }
        return java.util.Optional.empty();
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

    private boolean isAlreadyPaidOrProgressed(TrangThaiDon status) {
        return status == TrangThaiDon.PAID
                || status == TrangThaiDon.PREPARING
                || status == TrangThaiDon.SHIPPING
                || status == TrangThaiDon.DELIVERED;
    }

    private void markOrderAndPaymentPaid(DonHang order, ThanhToan payment) {
        LocalDateTime now = LocalDateTime.now();
        payment.setTrangThai("PAID");
        payment.setThoiDiemThanhToan(now);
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

        sendPaidInvoiceEmail(order);
    }

    @Transactional(noRollbackFor = AppException.class)
    public PayOsWebhookResponse handlePayOsWebhook(PayOsWebhookRequest webhook, String clientIp) {
        if (!paymentGateway.verifyWebhookSignature(webhook)) {
            auditService.recordEvent(
                    null,
                    "INVALID_PAYMENT_SIGNATURE",
                    "HIGH",
                    "/api/v1/payments/payos/webhook",
                    clientIp,
                    "Chữ ký HMAC PayOS không hợp lệ cho đơn " + webhook.soDonHang()
            );
            throw new AppException(ErrorCode.INVALID_PAYMENT_SIGNATURE);
        }

        DonHang order = orders.findBySoDonHangIgnoreCase(webhook.soDonHang().trim())
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));

        if (order.getTongThanhToan().compareTo(webhook.amount()) != 0) {
            auditService.recordEvent(
                    order.getNguoiDung(),
                    "INVALID_PAYMENT_SIGNATURE",
                    "HIGH",
                    "/api/v1/payments/payos/webhook",
                    clientIp,
                    "Lệch số tiền thanh toán đơn " + order.getSoDonHang()
            );
            throw new AppException(ErrorCode.PAYMENT_AMOUNT_MISMATCH);
        }

        if (isAlreadyPaidOrProgressed(order.getTrangThai())) {
            return new PayOsWebhookResponse(
                    true,
                    order.getSoDonHang(),
                    order.getTrangThai().name().toLowerCase(Locale.ROOT)
            );
        }

        ThanhToan payment = payments.findByMaGiaoDichIgnoreCase(webhook.maGiaoDich().trim())
                .or(() -> payments.findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(order.getMaDonHang()))
                .orElseGet(() -> {
                    ThanhToan fresh = new ThanhToan();
                    fresh.setDonHang(order);
                    fresh.setCongThanhToan("PAYOS");
                    fresh.setMaGiaoDich(webhook.maGiaoDich().trim());
                    fresh.setSoTien(webhook.amount());
                    return fresh;
                });

        payment.setChuKyHmacHopLe(true);
        payment.setDuLieuPhanHoi(serializeWebhook(webhook));

        if ("PAID".equalsIgnoreCase(webhook.status().trim())) {
            markOrderAndPaymentPaid(order, payment);
        } else {
            payment.setTrangThai(webhook.status().trim().toUpperCase(Locale.ROOT));
            payments.save(payment);
        }

        return new PayOsWebhookResponse(
                true,
                order.getSoDonHang(),
                order.getTrangThai().name().toLowerCase(Locale.ROOT)
        );
    }

    private void sendPaidInvoiceEmail(DonHang order) {
        if (emailService == null || order.getNguoiDung() == null) {
            return;
        }
        byte[] pdfBytes = invoicePdfService != null
                ? invoicePdfService.generateInvoicePdfForOrder(order)
                : null;
        emailService.sendInvoiceEmail(
                order.getNguoiDung().getEmail(),
                order.getNguoiDung().getHoTen(),
                order.getSoDonHang(),
                pdfBytes
        );
    }

    private String serializeWebhook(PayOsWebhookRequest webhook) {
        try {
            return objectMapper.writeValueAsString(webhook);
        } catch (JsonProcessingException ex) {
            return null;
        }
    }

    private String randomToken(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }
}
