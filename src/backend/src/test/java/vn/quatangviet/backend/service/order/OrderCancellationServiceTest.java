package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.order.OrderCancelRequest;
import vn.quatangviet.backend.model.dto.order.OrderCancelResponse;
import vn.quatangviet.backend.model.entity.ChiTietDon;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;
import vn.quatangviet.backend.service.design.GreetingQrService;
import vn.quatangviet.backend.service.marketing.VoucherService;
import vn.quatangviet.backend.service.payment.RefundService;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderCancellationServiceTest {

    @Mock private OrderAccessService orderAccess;
    @Mock private DonHangRepository orders;
    @Mock private ChiTietDonRepository orderItems;
    @Mock private DiemGiaoHangRepository shipments;
    @Mock private ThanhToanRepository payments;
    @Mock private HopQuaRepository products;
    @Mock private VoucherService vouchers;
    @Mock private GreetingQrService greetingQr;
    @Mock private SecurityAuditService auditService;
    @Mock private RefundService refunds;
    @InjectMocks private OrderCancellationService cancellations;

    @ParameterizedTest
    @CsvSource({
            "PREPARING, 'Đơn đang chuẩn bị quà, không thể tự hủy'",
            "SHIPPING, 'Đơn đang giao, bạn không thể hủy'",
            "DELIVERED, 'Đơn đã giao, bạn không thể hủy'",
            "CANCELLED, Đơn hàng này đã được hủy"
    })
    void cancelOrder_explainsCurrentStatus(TrangThaiDon status, String message) {
        DonHang order = createOrder(1L, "QTV-20261228-1001", status);
        when(orderAccess.lockOwnedOrder(1L, "QTV-20261228-1001")).thenReturn(order);

        AppException ex = assertThrows(AppException.class,
                () -> cancellations.cancelOrder(1L, "QTV-20261228-1001", new OrderCancelRequest("Đổi ý")));
        assertEquals(ErrorCode.ORDER_CANCEL_LOCKED, ex.getErrorCode());
        assertEquals(message, ex.getMessage());
        verifyNoInteractions(products, vouchers, refunds);
        assertNull(order.getThoiDiemHuy());
    }

    @Test
    void cancelOrder_whenPending_cancelsAndRestoresStock() {
        DonHang order = createOrder(1L, "QTV-20261228-1002", TrangThaiDon.PENDING);
        HopQua gift = new HopQua();
        gift.setMaHopQua(1L);
        ChiTietDon line = new ChiTietDon();
        line.setHopQua(gift);
        line.setSoLuong(4);

        when(orderAccess.lockOwnedOrder(1L, "QTV-20261228-1002")).thenReturn(order);
        when(orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(100L)).thenReturn(List.of(line));

        OrderCancelResponse res = cancellations.cancelOrder(
                1L, "QTV-20261228-1002", new OrderCancelRequest("Đặt nhầm số lượng"));

        assertEquals("cancelled", res.trangThai());
        assertNotNull(order.getThoiDiemHuy());
        verify(shipments).updateStatusByOrderId(100L, "CANCELLED");
        verify(products).incrementStock(1L, 4);
        verifyNoInteractions(refunds, greetingQr);
    }

    @Test
    void cancelOrder_aggregatesSameProductAndRestoresInAscendingIdOrder() {
        DonHang order = createOrder(1L, "QTV-20261228-1009", TrangThaiDon.PENDING);
        HopQua gift5 = new HopQua();
        gift5.setMaHopQua(5L);
        HopQua gift2 = new HopQua();
        gift2.setMaHopQua(2L);

        ChiTietDon line1 = new ChiTietDon();
        line1.setHopQua(gift5);
        line1.setSoLuong(2);
        ChiTietDon line2 = new ChiTietDon();
        line2.setHopQua(gift2);
        line2.setSoLuong(4);
        ChiTietDon line3 = new ChiTietDon();
        line3.setHopQua(gift5);
        line3.setSoLuong(3);

        when(orderAccess.lockOwnedOrder(1L, "QTV-20261228-1009")).thenReturn(order);
        when(orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(100L)).thenReturn(List.of(line1, line2, line3));

        cancellations.cancelOrder(1L, "QTV-20261228-1009", new OrderCancelRequest("Hủy nhiều dòng"));

        InOrder inOrder = Mockito.inOrder(products);
        inOrder.verify(products).incrementStock(2L, 4);
        inOrder.verify(products).incrementStock(5L, 5);
    }

    @ParameterizedTest
    @CsvSource({"3, MEDIUM", "5, HIGH"})
    void cancelOrder_whenPaid_restoresVoucherDeactivatesQrAndLogsAbuse(long count, String severity) {
        DonHang order = createOrder(1L, "QTV-20261228-1003", TrangThaiDon.PAID);
        MaGiamGia voucher = new MaGiamGia();
        voucher.setMaVoucher(15L);
        order.setMaGiamGia(voucher);

        when(orderAccess.lockOwnedOrder(1L, "QTV-20261228-1003")).thenReturn(order);
        when(orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(100L)).thenReturn(List.of());
        when(orders.countCustomerCancellations(eq(1L), any(LocalDateTime.class))).thenReturn(count);

        OrderCancelResponse res = cancellations.cancelOrder(
                1L, "QTV-20261228-1003", new OrderCancelRequest("Hủy đơn đã thanh toán"), "10.0.0.1");

        assertEquals("cancelled", res.trangThai());
        assertNotNull(order.getThoiDiemHuy());
        verify(orders).countCustomerCancellations(1L, order.getThoiDiemHuy().minusHours(24));
        verify(refunds).requestForCancelledOrder(order, "10.0.0.1");
        verify(vouchers).returnUsage(15L);
        verify(greetingQr).deactivateForOrder(100L);
        verify(auditService).recordEvent(
                eq(order.getNguoiDung()),
                eq("ORDER_CANCEL_ABUSE"),
                eq(severity),
                eq("/api/v1/orders/QTV-20261228-1003/cancel"),
                eq("10.0.0.1"),
                contains(count + " đơn hàng"));
    }

    private DonHang createOrder(Long userId, String code, TrangThaiDon status) {
        DonHang o = new DonHang();
        o.setMaDonHang(100L);
        var user = new NguoiDung();
        user.setMaNguoiDung(userId);
        o.setNguoiDung(user);
        o.setSoDonHang(code);
        o.setTrangThai(status);
        return o;
    }
}
