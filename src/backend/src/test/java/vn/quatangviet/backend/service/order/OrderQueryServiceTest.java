package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.common.PaginationMeta;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.PhanBoGiaoHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.design.GreetingQrService;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderQueryServiceTest {

    @Mock private OrderAccessService orderAccess;
    @Mock private DonHangRepository orders;
    @Mock private ChiTietDonRepository orderItems;
    @Mock private DiemGiaoHangRepository shipments;
    @Mock private PhanBoGiaoHangRepository allocations;
    @Mock private ThanhToanRepository payments;
    @Mock private GreetingQrService greetingQr;
    @InjectMocks private OrderQueryService queries;

    @Test
    void blankStatusUsesOnlyCurrentAccountAndDefaultPage() {
        var page = PageRequest.of(0, 12);
        when(orders.findByNguoiDung_MaNguoiDungOrderByNgayTaoDesc(7L, page))
                .thenReturn(new PageImpl<>(List.of(), page, 0));

        var result = queries.listUserOrders(7L, "  ", 0, null);

        assertThat(result.data().items()).isEmpty();
        assertThat(result.meta()).isEqualTo(new PaginationMeta(1, 12, 0, 0));
    }

    @Test
    void statusIsCaseInsensitiveAndPageSizeIsCapped() {
        var page = PageRequest.of(1, 50);
        when(orders.findByNguoiDung_MaNguoiDungAndTrangThaiOrderByNgayTaoDesc(7L, TrangThaiDon.PAID, page))
                .thenReturn(new PageImpl<>(List.of(order(TrangThaiDon.PAID)), page, 51));

        var result = queries.listUserOrders(7L, " Paid ", 2, 80);

        assertThat(result.data().items()).singleElement().satisfies(item -> {
            assertThat(item.soDonHang()).isEqualTo("QTV-1");
            assertThat(item.trangThai()).isEqualTo("paid");
        });
        assertThat(result.meta()).isEqualTo(new PaginationMeta(2, 50, 51, 2));
    }

    @Test
    void invalidFilterFailsBeforeQueryingOrders() {
        var error = assertThrows(AppException.class, () -> queries.listUserOrders(7L, "unknown", 1, 12));

        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.INVALID_ORDER_STATUS);
        assertThat(error.getFields()).containsKey("status");
        verifyNoInteractions(orders);
    }

    @Test
    void deniedAccessStopsBeforeLoadingPrivateDetails() {
        when(orderAccess.loadOwnedOrder(8L, "QTV-1")).thenThrow(new AppException(ErrorCode.FORBIDDEN));

        var error = assertThrows(AppException.class, () -> queries.getOrderDetail(8L, "QTV-1"));

        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.FORBIDDEN);
        verifyNoInteractions(orderItems, shipments, allocations, payments, greetingQr);
    }

    @ParameterizedTest
    @CsvSource({"CANCELLED,REFUND_PENDING", "PREPARING,PAID"})
    void prefersRelevantPaymentOverLatestAttempt(TrangThaiDon status, String paymentStatus) {
        when(orderAccess.loadOwnedOrder(7L, "QTV-1")).thenReturn(order(status));
        var payment = new ThanhToan();
        payment.setTrangThai(paymentStatus);
        when(payments.findFirstByDonHang_MaDonHangAndTrangThaiOrderByNgayTaoDesc(1L, paymentStatus))
                .thenReturn(Optional.of(payment));

        var detail = queries.getOrderDetail(7L, "QTV-1");

        assertThat(detail.thanhToan().trangThai()).isEqualTo(paymentStatus);
        assertThat(detail.choPhepTuHuy()).isFalse();
        verify(payments, never()).findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(1L);
    }

    @Test
    void showsLatestAttemptIfNoPaymentSucceeded() {
        when(orderAccess.loadOwnedOrder(7L, "QTV-1")).thenReturn(order(TrangThaiDon.PENDING));
        var attempt = new ThanhToan();
        attempt.setTrangThai("FAILED");
        when(payments.findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(1L)).thenReturn(Optional.of(attempt));

        var detail = queries.getOrderDetail(7L, "QTV-1");

        assertThat(detail.thanhToan().trangThai()).isEqualTo("FAILED");
        assertThat(detail.choPhepTuHuy()).isTrue();
    }

    private DonHang order(TrangThaiDon status) {
        var order = new DonHang();
        order.setMaDonHang(1L);
        order.setSoDonHang("QTV-1");
        order.setTrangThai(status);
        return order;
    }
}
