package vn.quatangviet.backend.service.payment;

import com.fasterxml.jackson.core.JsonProcessingException;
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

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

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
        payment.setMaGiaoDich(transactionCode);
        payment.setSoTien(order.getTongThanhToan());
        payment.setDonViTienTe("VND");
        payment.setMaVietQr(gatewayResponse.qrCode());
        payment.setTrangThai("PENDING");
        payment.setChuKyHmacHopLe(false);
        payments.save(payment);

        return gatewayResponse;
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

        if (order.getTrangThai() == TrangThaiDon.PAID
                || order.getTrangThai() == TrangThaiDon.PREPARING
                || order.getTrangThai() == TrangThaiDon.SHIPPING
                || order.getTrangThai() == TrangThaiDon.DELIVERED) {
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
