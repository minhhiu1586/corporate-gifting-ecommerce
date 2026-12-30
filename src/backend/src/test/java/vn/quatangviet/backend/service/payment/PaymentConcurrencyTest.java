package vn.quatangviet.backend.service.payment;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.order.OrderCancelRequest;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookRequest;
import vn.quatangviet.backend.model.dto.payment.PayOsCreateResponse;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.auth.NhatKyAnToanRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.marketing.ReminderSchedulerService;
import vn.quatangviet.backend.service.order.OrderExpiryScheduler;
import vn.quatangviet.backend.service.order.OrderCancellationService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ActiveProfiles("test")
@MockitoBean(types = MediaUploadService.class)
@SpringBootTest
class PaymentConcurrencyTest {

    @Autowired private PaymentService paymentService;
    @Autowired private OrderExpiryScheduler expiry;
    @Autowired private OrderCancellationService cancellations;
    @Autowired private NguoiDungRepository users;
    @Autowired private DonHangRepository orders;
    @Autowired private ThanhToanRepository payments;
    @Autowired private NhatKyAnToanRepository alerts;
    @MockitoBean private PaymentGateway gateway;
    @MockitoBean private InvoicePdfService invoices;
    @MockitoBean private BrevoEmailService email;
    @MockitoBean private ReminderSchedulerService reminders;

    private final String code = UUID.randomUUID().toString().substring(0, 12).toUpperCase();
    private final BigDecimal amount = new BigDecimal("900000");
    private Long customerId;
    private Long paymentId;

    @BeforeEach
    void createPendingPayment() {
        NguoiDung customer = new NguoiDung();
        customer.setEmail(code + "@example.com");
        customer.setHoTen("Khách hàng");
        customer.setMatKhauBam("test");
        customerId = users.save(customer).getMaNguoiDung();

        DonHang order = new DonHang();
        order.setNguoiDung(customer);
        order.setSoDonHang(code);
        order.setTongThanhToan(amount);
        orders.save(order);

        paymentId = newPayment(order, "PAY-" + code);
        when(gateway.verifyWebhookSignature(any())).thenReturn(true);
    }

    private Long newPayment(DonHang order, String transactionCode) {
        ThanhToan payment = new ThanhToan();
        payment.setDonHang(order);
        payment.setMaGiaoDich(transactionCode);
        payment.setSoTien(amount);
        return payments.save(payment).getMaThanhToan();
    }

    @Test
    void concurrentRequestsShareOneLinkAndPreserveDeadline() throws Exception {
        payments.deleteById(paymentId);
        var deadline = currentOrder().hanThanhToan();
        offerLink();
        when(gateway.linkState(any())).thenReturn(PaymentLinkState.OPEN);
        var results = new ConcurrentLinkedQueue<PayOsCreateResponse>();
        Runnable create = () -> results.add(paymentService.createPayOsPayment(customerId, code));
        runTogether(create, create);
        create.run();
        assertEquals(3, results.size());
        var attempts = payments.findByDonHang_MaDonHangOrderByMaThanhToanAsc(currentOrder().getMaDonHang());
        assertEquals(1, attempts.size());
        var saved = attempts.get(0);
        assertEquals(Long.toString(70_000_000_000_000L + saved.getMaThanhToan()), saved.getMaGiaoDich());
        for (var response : results) {
            assertEquals(saved.getMaGiaoDich(), response.maGiaoDich());
            assertEquals("https://example.org/payment", response.checkoutUrl());
            assertEquals("test-qr", response.qrCode());
            assertEquals(0, amount.compareTo(response.soTien()));
        }
        assertEquals(deadline, currentOrder().hanThanhToan());
        verify(gateway).createPayment(any(DonHang.class), anyLong());
    }

    private void offerLink() {
        when(gateway.createPayment(any(DonHang.class), anyLong())).thenAnswer(call ->
                new PayOsCreateResponse("https://example.org/payment", "test-qr",
                        call.getArgument(1, Long.class).toString(), amount));
    }

    @Test
    void creationFailureRollsBackProvisionalPayment() {
        payments.deleteById(paymentId);
        when(gateway.createPayment(any(DonHang.class), anyLong()))
                .thenThrow(new AppException(ErrorCode.PAYMENT_UNAVAILABLE));
        assertThrows(AppException.class, () -> paymentService.createPayOsPayment(customerId, code));
        assertEquals(0, payments.findByDonHang_MaDonHangOrderByMaThanhToanAsc(currentOrder().getMaDonHang()).size());
    }

    @Test
    void unknownStatusAndLegacyOpenLinkCannotCreateAnotherPayment() {
        when(gateway.linkState(any())).thenReturn(PaymentLinkState.UNCONFIRMED, PaymentLinkState.OPEN);
        for (int i = 0; i < 2; i++) {
            var error = assertThrows(AppException.class, () -> paymentService.createPayOsPayment(customerId, code));
            assertEquals(ErrorCode.PAYMENT_UNAVAILABLE, error.getErrorCode());
        }
        verify(gateway, never()).createPayment(any(DonHang.class), anyLong());
        assertEquals("PENDING", currentPayment().getTrangThai());
    }

    @Test
    void closedUnpaidAttemptAllowsReplacementAndLatePaymentStillCountsOnce() throws Exception {
        offerLink();
        when(gateway.linkState(any())).thenReturn(PaymentLinkState.CLOSED_UNPAID);
        var second = paymentService.createPayOsPayment(customerId, code);
        assertEquals("FAILED", currentPayment().getTrangThai());

        runTogether(this::pay, () -> notifyPayment(second.maGiaoDich(), amount));
        pay();
        notifyPayment(second.maGiaoDich(), amount);

        var order = currentOrder();
        assertEquals(TrangThaiDon.PAID, order.getTrangThai());
        assertEquals(1, payments.findByDonHang_MaDonHangAndTrangThai(order.getMaDonHang(), "PAID").size());
        var refunds = payments.findByDonHang_MaDonHangAndTrangThai(order.getMaDonHang(), "REFUND_PENDING");
        assertEquals(1, refunds.size());
        assertEquals(1, refundAlertCount(refunds.get(0).getMaGiaoDich()));
        verify(invoices).generateInvoicePdfForOrder(any());
    }

    @ParameterizedTest
    @ValueSource(longs = {899999, 900001})
    void wrongAmountLeavesOrderPendingAndAcceptsLaterConfirmation(long received) {
        var error = assertThrows(AppException.class,
                () -> notifyPayment("PAY-" + code, BigDecimal.valueOf(received)));
        assertEquals(ErrorCode.PAYMENT_AMOUNT_MISMATCH, error.getErrorCode());
        assertEquals(TrangThaiDon.PENDING, currentOrder().getTrangThai());
        assertEquals("PENDING", currentPayment().getTrangThai());
        verifyNoInteractions(email, invoices);
        pay();
        assertEquals(TrangThaiDon.PAID, currentOrder().getTrangThai());
        verify(invoices).generateInvoicePdfForOrder(any());
    }

    @Test
    void expiryRacingWithConfirmation_keepsPaymentOrRequestsOneRefund() throws Exception {
        makeOverdue();
        Long id = currentOrder().getMaDonHang();
        runTogether(this::pay, () -> cancellations.expireUnpaidOrder(id, List.of("PAY-" + code)));
        pay();
        if (currentOrder().getTrangThai() == TrangThaiDon.CANCELLED) {
            assertOneRefund();
            verifyNoInteractions(email, invoices);
        } else {
            assertEquals(TrangThaiDon.PAID, currentOrder().getTrangThai());
            assertEquals("PAID", currentPayment().getTrangThai());
            assertEquals(0, refundAlertCount("PAY-" + code));
            verify(invoices).generateInvoicePdfForOrder(any());
        }
    }

    @Test
    void simultaneousWebhooks_issueOneInvoice() throws Exception {
        runTogether(this::pay, this::pay);

        assertEquals(TrangThaiDon.PAID, currentOrder().getTrangThai());
        assertEquals("PAID", currentPayment().getTrangThai());
        assertNotNull(currentPayment().getMaXacThucPdf());
        verify(invoices).generateInvoicePdfForOrder(any());
        verify(email).sendInvoiceEmail(any(), any(), eq(code), any());
    }

    @Test
    void cancellationBeforePayment_neverIssuesInvoice() {
        cancel();
        pay();
        pay();

        assertOneRefund();
        verifyNoInteractions(email, invoices);
    }

    @Test
    void cancellationAfterPayment_flagsOriginalTransaction() {
        pay();
        cancel();
        pay();

        assertOneRefund();
        verify(invoices).generateInvoicePdfForOrder(any());
    }

    @Test
    void simultaneousPaymentAndCancellation_requireOneRefund() throws Exception {
        runTogether(this::cancel, this::pay);
        pay();

        assertOneRefund();
    }

    @Test
    void unknownPaymentAndWrongOrder_doNotChangeExistingPayment() {
        var unknown = new PayOsWebhookRequest(code, "UNKNOWN", amount, "PAID", "test");
        var mismatch = new PayOsWebhookRequest("OTHER", "PAY-" + code, amount, "PAID", "test");

        for (var request : List.of(unknown, mismatch)) {
            var ex = assertThrows(AppException.class, () -> paymentService.handlePayOsWebhook(request, "127.0.0.1"));
            assertEquals(ErrorCode.ORDER_NOT_FOUND, ex.getErrorCode());
        }
        assertEquals(TrangThaiDon.PENDING, currentOrder().getTrangThai());
        assertEquals("PENDING", currentPayment().getTrangThai());
        verifyNoInteractions(email, invoices);
    }

    @Test
    void failedNotificationAfterCancel_doesNotMarkMoneyReceived() {
        cancel();
        var failed = new PayOsWebhookRequest(code, "PAY-" + code, amount, "FAILED", "test");
        paymentService.handlePayOsWebhook(failed, "127.0.0.1");

        assertEquals("FAILED", currentPayment().getTrangThai());
        assertEquals(TrangThaiDon.CANCELLED, currentOrder().getTrangThai());
        verifyNoInteractions(invoices, email);
    }

    @Test
    void secondPaymentForPaidOrder_keepsOriginalInvoiceAndFlagsExtraMoney() {
        Long extraId = newPayment(currentOrder(), "EXTRA-" + code);
        pay();
        var extra = new PayOsWebhookRequest(code, "EXTRA-" + code, amount, "PAID", "test");

        paymentService.handlePayOsWebhook(extra, "127.0.0.1");
        paymentService.handlePayOsWebhook(extra, "127.0.0.1");

        assertEquals(TrangThaiDon.PAID, currentOrder().getTrangThai());
        assertEquals("PAID", currentPayment().getTrangThai());
        assertEquals("REFUND_PENDING", payments.findById(extraId).orElseThrow().getTrangThai());
        assertEquals(1, refundAlertCount("EXTRA-" + code));
        verify(invoices).generateInvoicePdfForOrder(any());
    }

    @Test
    void expiredOrder_cannotRequestAnotherQr() {
        makeOverdue();

        var error = assertThrows(AppException.class, () -> paymentService.createPayOsPayment(customerId, code));

        assertEquals(ErrorCode.PAYMENT_WINDOW_CLOSED, error.getErrorCode());
        verifyNoInteractions(gateway);
    }

    @Test
    void verifiedPaymentRecoversMissingWebhookAndIgnoresRetry() {
        makeOverdue();
        when(gateway.linkState(any())).thenReturn(PaymentLinkState.PAID);
        expiry.expireOrders();
        assertEquals(TrangThaiDon.PAID, currentOrder().getTrangThai());
        var invoice = currentPayment().getMaXacThucPdf();
        pay();
        assertEquals("PAID", currentPayment().getTrangThai());
        assertEquals(invoice, currentPayment().getMaXacThucPdf());
    }

    @Test
    void uncertainPayment_keepsOrderUntilConfirmedClosed() {
        makeOverdue();
        when(gateway.linkState(any())).thenThrow(new IllegalStateException());
        expiry.expireOrders();
        assertEquals(TrangThaiDon.PENDING, currentOrder().getTrangThai());

        org.mockito.Mockito.doReturn(PaymentLinkState.CLOSED_UNPAID).when(gateway).linkState(any());
        expiry.expireOrders();
        assertEquals(TrangThaiDon.CANCELLED, currentOrder().getTrangThai());
        assertEquals("FAILED", currentPayment().getTrangThai());

        pay();
        pay();
        assertOneRefund();
        verifyNoInteractions(email, invoices);
    }

    @Test
    void anotherPaymentStillOpen_preventsAutomaticCancellation() {
        makeOverdue();
        newPayment(currentOrder(), "OTHER-" + code);
        when(gateway.linkState(any())).thenAnswer(call ->
                call.getArgument(0, ThanhToan.class).getMaThanhToan().equals(paymentId)
                        ? PaymentLinkState.CLOSED_UNPAID : PaymentLinkState.OPEN);

        expiry.expireOrders();

        assertEquals(TrangThaiDon.PENDING, currentOrder().getTrangThai());
        assertEquals("PENDING", currentPayment().getTrangThai());
    }

    @Test
    void paymentConfirmedDuringLookup_isNotCancelled() {
        makeOverdue();
        when(gateway.linkState(any())).thenAnswer(call -> {
            if (call.getArgument(0, ThanhToan.class).getMaThanhToan().equals(paymentId)) {
                pay();
            }
            return PaymentLinkState.CLOSED_UNPAID;
        });

        expiry.expireOrders();

        assertEquals(TrangThaiDon.PAID, currentOrder().getTrangThai());
        assertEquals("PAID", currentPayment().getTrangThai());
    }

    @Test
    void newPaymentWhileChecking_invalidatesPreviousResult() {
        makeOverdue();
        var order = currentOrder();
        newPayment(order, "OTHER-" + code);

        cancellations.expireUnpaidOrder(order.getMaDonHang(), List.of("PAY-" + code));

        assertEquals(TrangThaiDon.PENDING, currentOrder().getTrangThai());
    }

    private void makeOverdue() {
        var order = currentOrder();
        order.setNgayTao(LocalDateTime.now().minusMinutes(16));
        orders.save(order);
    }

    private void pay() {
        notifyPayment("PAY-" + code, amount);
    }

    private void notifyPayment(String transaction, BigDecimal received) {
        var request = new PayOsWebhookRequest(code, transaction, received, "PAID", "test");
        paymentService.handlePayOsWebhook(request, "127.0.0.1");
    }

    private void cancel() {
        cancellations.cancelOrder(customerId, code, new OrderCancelRequest("Đặt nhầm số lượng"));
    }

    private DonHang currentOrder() {
        return orders.findBySoDonHangIgnoreCase(code).orElseThrow();
    }

    private ThanhToan currentPayment() {
        return payments.findById(paymentId).orElseThrow();
    }

    private void assertOneRefund() {
        assertEquals(TrangThaiDon.CANCELLED, currentOrder().getTrangThai());
        assertEquals("REFUND_PENDING", currentPayment().getTrangThai());
        assertNotNull(currentPayment().getThoiDiemThanhToan());
        assertEquals(1, refundAlertCount("PAY-" + code));
    }

    private long refundAlertCount(String transactionCode) {
        return alerts.findAll().stream()
                .filter(alert -> "PAYMENT_REFUND_REQUIRED".equals(alert.getLoaiCanhBao()))
                .filter(alert -> alert.getChiTiet().contains(transactionCode))
                .count();
    }

    private void runTogether(Runnable first, Runnable second) throws Exception {
        CyclicBarrier start = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                first.run();
                return null;
            });
            var b = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                second.run();
                return null;
            });
            a.get(15, TimeUnit.SECONDS);
            b.get(15, TimeUnit.SECONDS);
        }
    }
}
