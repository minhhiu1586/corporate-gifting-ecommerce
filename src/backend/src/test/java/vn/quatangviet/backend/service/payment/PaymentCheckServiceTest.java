package vn.quatangviet.backend.service.payment;

import java.util.List;
import org.junit.jupiter.api.Test;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.order.OrderAccessService;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PaymentCheckServiceTest {
    private final OrderAccessService access = mock(OrderAccessService.class);
    private final ThanhToanRepository payments = mock(ThanhToanRepository.class);
    private final PaymentGateway gateway = mock(PaymentGateway.class);
    private final PaymentService service = mock(PaymentService.class);
    private final PaymentCheckService checks = new PaymentCheckService(access, payments, gateway, service);

    @Test
    void checksOwnershipBeforeContactingPayOs() {
        when(access.loadOwnedOrder(2L, "A")).thenThrow(new AppException(ErrorCode.FORBIDDEN));
        assertThrows(AppException.class, () -> checks.check(2L, "A"));
        verifyNoInteractions(payments, gateway, service);
    }

    @Test
    void onlyReconcilesVerifiedPaymentsAndSkipsPaidOrders() {
        var order = new DonHang();
        order.setMaDonHang(7L);
        order.setTrangThai(TrangThaiDon.PENDING);
        when(access.loadOwnedOrder(1L, "A")).thenReturn(order);
        var payment = new ThanhToan();
        payment.setCongThanhToan("PAYOS");
        payment.setDonViTienTe("VND");
        when(payments.findByDonHang_MaDonHangOrderByMaThanhToanAsc(7L)).thenReturn(List.of(payment));
        when(gateway.linkState(payment)).thenReturn(PaymentLinkState.OPEN, PaymentLinkState.UNCONFIRMED, PaymentLinkState.PAID);
        assertFalse(checks.check(1L, "A"));
        assertThrows(AppException.class, () -> checks.check(1L, "A"));
        verifyNoInteractions(service);
        assertTrue(checks.check(1L, "A"));
        order.setTrangThai(TrangThaiDon.PAID);
        assertTrue(checks.check(1L, "A"));
        verify(service).reconcileVerifiedPayment(payment);
        verify(gateway, times(3)).linkState(payment);
    }
}
