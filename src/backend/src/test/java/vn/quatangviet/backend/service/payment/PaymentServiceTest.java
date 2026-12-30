package vn.quatangviet.backend.service.payment;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.web.client.RestClient;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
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
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    private static final String SECRET = "test-payos-checksum-key";

    @Mock private DonHangRepository orders;
    @Mock private ThanhToanRepository payments;
    @Mock private MaQrLoiChucRepository qrCodes;
    @Mock private OrderAccessService orderAccess;
    @Mock private SecurityAuditService auditService;
    @Mock private ApplicationEventPublisher events;
    @Mock private PremiumPaymentService premium;

    private HmacSignatureService hmac;
    private PayOsVietQrGateway gateway;
    private PaymentService paymentService;

    @BeforeEach
    void setUp() {
        hmac = new HmacSignatureService();
        gateway = new PayOsVietQrGateway(hmac, "test", "test", SECRET,
                "https://example.com/success", "https://example.com/cancel", RestClient.builder());
        paymentService = new PaymentService(
                orders, payments, qrCodes, orderAccess, gateway, auditService, new ObjectMapper(),
                new RefundService(payments, auditService), events, premium);
    }

    @ParameterizedTest
    @CsvSource({
            "PAID, false, Đơn hàng này đã được thanh toán",
            "SHIPPING, false, Đơn hàng này đã được thanh toán",
            "CANCELLED, false, 'Đơn đã hủy, không thể thanh toán'",
            "CANCELLED, true, Đơn đã hủy do hết hạn thanh toán"
    })
    void refusesPaymentForClosedOrders(TrangThaiDon status, boolean expired, String message) {
        var order = new DonHang();
        order.setTrangThai(status);
        order.setHuyTuDong(expired);
        when(orderAccess.lockOwnedOrder(1L, "QTV-01")).thenReturn(order);

        var error = assertThrows(AppException.class, () -> paymentService.createPayOsPayment(1L, "QTV-01"));

        assertEquals(ErrorCode.ORDER_NOT_PAYABLE, error.getErrorCode());
        assertEquals(message, error.getMessage());
        verifyNoInteractions(payments);
    }

    @Test
    void handlePayOsWebhook_invalidSignature_throwsAndLogsHighAudit() {
        PayOsWebhookRequest req = new PayOsWebhookRequest(
                "QTV-20261228-1001", "PAYOS-TX-1", new BigDecimal("850000"), "PAID", "bad-signature");

        AppException ex = assertThrows(AppException.class,
                () -> paymentService.handlePayOsWebhook(req, "127.0.0.1"));

        assertEquals(ErrorCode.INVALID_PAYMENT_SIGNATURE, ex.getErrorCode());
        verify(auditService).recordEvent(
                eq(null), eq("INVALID_PAYMENT_SIGNATURE"), eq("HIGH"),
                eq("/api/v1/payments/payos/webhook"), eq("127.0.0.1"), contains("QTV-20261228-1001"));
    }

    @Test
    void handlePayOsWebhook_validPaid_marksOrderPaidAndActivatesQr() {
        DonHang order = new DonHang();
        order.setMaDonHang(10L);
        order.setSoDonHang("QTV-20261228-1001");
        order.setTongThanhToan(new BigDecimal("850000"));
        order.setTrangThai(TrangThaiDon.PENDING);

        MaQrLoiChuc qr = new MaQrLoiChuc();
        qr.setMaQr(5L);
        qr.setDaKichHoat(false);

        PayOsWebhookRequest unsigned = new PayOsWebhookRequest(
                "QTV-20261228-1001", "PAYOS-TX-1", new BigDecimal("850000"), "PAID", "");
        String sig = hmac.sign(gateway.buildCanonicalPayload(unsigned), SECRET);
        PayOsWebhookRequest signed = new PayOsWebhookRequest(
                "QTV-20261228-1001", "PAYOS-TX-1", new BigDecimal("850000"), "PAID", sig);

        mockPayment(order, "PAYOS-TX-1");
        when(qrCodes.findByDonHang_MaDonHang(10L)).thenReturn(List.of(qr));

        PayOsWebhookResponse res = paymentService.handlePayOsWebhook(signed, "127.0.0.1");

        assertTrue(res.verified());
        assertEquals("paid", res.trangThai());
        assertEquals(TrangThaiDon.PAID, order.getTrangThai());
        assertTrue(qr.getDaKichHoat());
        paymentService.handlePayOsWebhook(signed, "127.0.0.1");
        verify(events).publishEvent(new OrderPaid(10L));
        verify(qrCodes).saveAll(List.of(qr));
    }

    @Test
    void handlePayOsWebhookPayload_v2ValidSignature_marksOrderPaidAndActivatesQr() {
        DonHang order = new DonHang();
        order.setMaDonHang(20L);
        order.setSoDonHang("QTV-20261228-2002");
        order.setTongThanhToan(new BigDecimal("900000"));
        order.setTrangThai(TrangThaiDon.PENDING);

        mockPayment(order, "1735300002020");

        MaQrLoiChuc qr = new MaQrLoiChuc();
        qr.setMaQr(9L);
        qr.setDaKichHoat(false);

        ObjectNode payload = signedPayload(900000);
        when(qrCodes.findByDonHang_MaDonHang(20L)).thenReturn(List.of(qr));

        PayOsWebhookResponse res = paymentService.handlePayOsWebhookPayload(payload, "127.0.0.1");

        assertTrue(res.verified());
        assertEquals("QTV-20261228-2002", res.soDonHang());
        assertEquals("paid", res.trangThai());
        assertEquals(TrangThaiDon.PAID, order.getTrangThai());
        assertTrue(qr.getDaKichHoat());
    }

    @ParameterizedTest
    @EnumSource(value = TrangThaiDon.class, mode = EnumSource.Mode.EXCLUDE, names = "PENDING")
    void newPaymentOnClosedOrder_requiresOneRefundWithoutReopeningOrder(TrangThaiDon status) {
        DonHang order = new DonHang();
        order.setSoDonHang("QTV-20261228-2002");
        order.setTrangThai(status);
        order.setTongThanhToan(new BigDecimal("900000"));
        ThanhToan payment = mockPayment(order, "1735300002020");
        ObjectNode payload = signedPayload(900000);

        paymentService.handlePayOsWebhookPayload(payload, "127.0.0.1");
        var paidAt = payment.getThoiDiemThanhToan();
        var replay = paymentService.handlePayOsWebhookPayload(payload, "127.0.0.1");

        assertEquals(status, order.getTrangThai());
        assertEquals(status.name().toLowerCase(java.util.Locale.ROOT), replay.trangThai());
        assertEquals("REFUND_PENDING", payment.getTrangThai());
        assertNotNull(paidAt);
        assertEquals(paidAt, payment.getThoiDiemThanhToan());
        assertTrue(payment.getChuKyHmacHopLe());
        assertEquals(payload.toString(), payment.getDuLieuPhanHoi());
        assertNull(payment.getMaXacThucPdf());
        verify(payments).save(payment);
        verifyNoInteractions(qrCodes, events);
        verify(auditService).recordEvent(eq(null), eq("PAYMENT_REFUND_REQUIRED"), eq("HIGH"),
                eq("/api/v1/payments/payos/webhook"), eq("127.0.0.1"), contains("1735300002020"));
    }

    @Test
    void amountMismatch_doesNotRequestRefund() {
        DonHang order = new DonHang();
        order.setTrangThai(TrangThaiDon.CANCELLED);
        order.setTongThanhToan(new BigDecimal("900000"));
        ThanhToan payment = mockPayment(order, "1735300002020");

        var ex = assertThrows(AppException.class,
                () -> paymentService.handlePayOsWebhookPayload(signedPayload(850000), "127.0.0.1"));

        assertEquals(ErrorCode.PAYMENT_AMOUNT_MISMATCH, ex.getErrorCode());
        assertEquals("PENDING", payment.getTrangThai());
        assertNull(payment.getThoiDiemThanhToan());
        verifyNoInteractions(qrCodes, events);
    }

    private ThanhToan mockPayment(DonHang order, String code) {
        ThanhToan payment = new ThanhToan();
        payment.setDonHang(order);
        payment.setMaGiaoDich(code);
        payment.setSoTien(order.getTongThanhToan());
        when(orders.lockByPaymentCode(code)).thenReturn(Optional.of(order));
        when(payments.findByMaGiaoDich(code)).thenReturn(Optional.of(payment));
        return payment;
    }

    private ObjectNode signedPayload(int amount) {
        ObjectNode payload = new ObjectMapper().createObjectNode();
        payload.put("code", "00");
        payload.put("success", true);
        ObjectNode data = payload.putObject("data");
        data.put("orderCode", 1735300002020L);
        data.put("amount", amount);
        data.put("code", "00");
        data.put("currency", "VND");
        payload.put("signature", hmac.sign(gateway.buildPayOsV2CanonicalPayload(data), SECRET));
        return payload;
    }

    @Test
    void handlePayOsWebhookPayload_v2InvalidSignature_throwsAndLogsHighAudit() {
        ObjectMapper mapper = new ObjectMapper();
        ObjectNode data = mapper.createObjectNode();
        data.put("orderCode", 1735300002020L);
        data.put("amount", 900000);

        ObjectNode payload = mapper.createObjectNode();
        payload.put("code", "00");
        payload.put("success", true);
        payload.set("data", data);
        payload.put("signature", "tampered-signature");

        AppException ex = assertThrows(AppException.class,
                () -> paymentService.handlePayOsWebhookPayload(payload, "127.0.0.1"));

        assertEquals(ErrorCode.INVALID_PAYMENT_SIGNATURE, ex.getErrorCode());
        verify(auditService).recordEvent(
                eq(null), eq("INVALID_PAYMENT_SIGNATURE"), eq("HIGH"),
                eq("/api/v1/payments/payos/webhook"), eq("127.0.0.1"), contains("1735300002020"));
    }
}
