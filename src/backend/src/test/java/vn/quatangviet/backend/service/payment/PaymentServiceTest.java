package vn.quatangviet.backend.service.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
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
import vn.quatangviet.backend.service.order.OrderService;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    private static final String SECRET = "test-payos-checksum-key";

    @Mock private DonHangRepository orders;
    @Mock private ThanhToanRepository payments;
    @Mock private MaQrLoiChucRepository qrCodes;
    @Mock private OrderService orderService;
    @Mock private SecurityAuditService auditService;

    private HmacSignatureService hmac;
    private PayOsVietQrGateway gateway;
    private PaymentService paymentService;

    @BeforeEach
    void setUp() {
        hmac = new HmacSignatureService();
        gateway = new PayOsVietQrGateway(hmac, SECRET, "http://localhost:3000/checkout/success");
        paymentService = new PaymentService(
                orders, payments, qrCodes, orderService, gateway, auditService, new ObjectMapper());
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

        when(orders.findBySoDonHangIgnoreCase("QTV-20261228-1001")).thenReturn(Optional.of(order));
        when(payments.findByMaGiaoDichIgnoreCase("PAYOS-TX-1")).thenReturn(Optional.empty());
        when(payments.findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(10L)).thenReturn(Optional.empty());
        when(qrCodes.findByDonHang_MaDonHang(10L)).thenReturn(List.of(qr));

        PayOsWebhookResponse res = paymentService.handlePayOsWebhook(signed, "127.0.0.1");

        assertTrue(res.verified());
        assertEquals("paid", res.trangThai());
        assertEquals(TrangThaiDon.PAID, order.getTrangThai());
        assertTrue(qr.getDaKichHoat());
    }

    @Test
    void handlePayOsWebhookPayload_v2ValidSignature_marksOrderPaidAndActivatesQr() {
        DonHang order = new DonHang();
        order.setMaDonHang(20L);
        order.setSoDonHang("QTV-20261228-2002");
        order.setTongThanhToan(new BigDecimal("900000"));
        order.setTrangThai(TrangThaiDon.PENDING);

        ThanhToan payment = new ThanhToan();
        payment.setMaThanhToan(3L);
        payment.setDonHang(order);
        payment.setMaGiaoDich("1735300002020");

        MaQrLoiChuc qr = new MaQrLoiChuc();
        qr.setMaQr(9L);
        qr.setDaKichHoat(false);

        ObjectMapper mapper = new ObjectMapper();
        ObjectNode data = mapper.createObjectNode();
        data.put("orderCode", 1735300002020L);
        data.put("amount", 900000);
        data.put("description", "TT QTV-20261228-2002");
        data.put("code", "00");
        data.put("desc", "success");
        data.put("currency", "VND");

        String sig = hmac.sign(gateway.buildPayOsV2CanonicalPayload(data), SECRET);

        ObjectNode payload = mapper.createObjectNode();
        payload.put("code", "00");
        payload.put("desc", "success");
        payload.put("success", true);
        payload.set("data", data);
        payload.put("signature", sig);

        when(payments.findByMaGiaoDichIgnoreCase("1735300002020")).thenReturn(Optional.of(payment));
        when(qrCodes.findByDonHang_MaDonHang(20L)).thenReturn(List.of(qr));

        PayOsWebhookResponse res = paymentService.handlePayOsWebhookPayload(payload, "127.0.0.1");

        assertTrue(res.verified());
        assertEquals("QTV-20261228-2002", res.soDonHang());
        assertEquals("paid", res.trangThai());
        assertEquals(TrangThaiDon.PAID, order.getTrangThai());
        assertTrue(qr.getDaKichHoat());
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
