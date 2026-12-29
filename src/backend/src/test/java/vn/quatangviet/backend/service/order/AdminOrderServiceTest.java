package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.order.AdminOrderStatusRequest;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminOrderServiceTest {

    @Mock private DonHangRepository orders;
    @Mock private DiemGiaoHangRepository shipments;
    @Mock private NguoiDungRepository users;
    @Mock private SecurityAuditService audit;
    @InjectMocks private AdminOrderService service;

    @ParameterizedTest
    @EnumSource(value = TrangThaiDon.class, names = {"PENDING", "PAID", "PREPARING", "DELIVERED", "CANCELLED"})
    void cannotSkipDeliveryOrReopenClosedOrder(TrangThaiDon status) {
        var order = new DonHang();
        order.setTrangThai(status);
        when(orders.findLockedBySoDonHang("QTV-01")).thenReturn(Optional.of(order));

        var error = assertThrows(AppException.class, () -> service.updateStatus(
                "QTV-01", new AdminOrderStatusRequest("delivered"), 1L, null));

        assertEquals(ErrorCode.INVALID_ORDER_STATUS, error.getErrorCode());
        assertEquals(error.getMessage(), error.getFields().get("trangThai"));
        assertEquals(status, order.getTrangThai());
        verify(orders, never()).save(any());
        verifyNoInteractions(shipments, audit);
    }

    @ParameterizedTest
    @CsvSource({
            "PAID, preparing, PREPARING",
            "PREPARING, shipping, SHIPPING",
            "SHIPPING, delivered, DELIVERED"
    })
    void updateStatus_validTransition_syncsAllShipmentStatuses(
            TrangThaiDon current,
            String requestedStatus,
            String expectedShipmentStatus) {
        var order = new DonHang();
        order.setMaDonHang(55L);
        order.setSoDonHang("QTV-02");
        order.setTrangThai(current);
        when(orders.findLockedBySoDonHang("QTV-02")).thenReturn(Optional.of(order));

        var response = service.updateStatus("QTV-02", new AdminOrderStatusRequest(requestedStatus), 1L, "127.0.0.1");

        assertEquals(requestedStatus, response.trangThaiMoi());
        verify(shipments).updateStatusByOrderId(55L, expectedShipmentStatus);
    }

    @Test
    void rejectsReversedFilterDatesBeforeLoadingOrders() {
        var today = LocalDate.now();
        var error = assertThrows(AppException.class,
                () -> service.listOrders(null, null, today, today.minusDays(1), 1, 12));
        assertEquals(ErrorCode.INVALID_DATE_RANGE, error.getErrorCode());
        assertEquals(error.getMessage(), error.getFields().get("to"));
        verifyNoInteractions(orders);
    }
}
