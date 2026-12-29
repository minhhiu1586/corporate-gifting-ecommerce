package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.order.DonHangRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderAccessServiceTest {

    @Mock private DonHangRepository orders;
    @InjectMocks private OrderAccessService access;

    @Test
    void ownerCanReadWithoutLocking() {
        var order = ownedOrder();
        when(orders.findBySoDonHangIgnoreCase("qtv-01")).thenReturn(Optional.of(order));

        assertSame(order, access.loadOwnedOrder(501L, " qtv-01 "));
        verifyNoMoreInteractions(orders);
    }

    @Test
    void ownerCanLockUsingNormalizedCode() {
        var order = ownedOrder();
        when(orders.findLockedBySoDonHang("QTV-01")).thenReturn(Optional.of(order));

        assertSame(order, access.lockOwnedOrder(501L, " qtV-01 "));
        verifyNoMoreInteractions(orders);
    }

    @Test
    void readingAnotherCustomersOrderIsForbidden() {
        when(orders.findBySoDonHangIgnoreCase("QTV-01")).thenReturn(Optional.of(ownedOrder()));

        var error = assertThrows(AppException.class, () -> access.loadOwnedOrder(502L, "QTV-01"));

        assertEquals(ErrorCode.FORBIDDEN, error.getErrorCode());
    }

    @Test
    void lockingAnotherCustomersOrderIsForbidden() {
        when(orders.findLockedBySoDonHang("QTV-01")).thenReturn(Optional.of(ownedOrder()));

        var error = assertThrows(AppException.class, () -> access.lockOwnedOrder(502L, "QTV-01"));

        assertEquals(ErrorCode.FORBIDDEN, error.getErrorCode());
    }

    @Test
    void missingOrderCannotBeRead() {
        when(orders.findBySoDonHangIgnoreCase("QTV-02")).thenReturn(Optional.empty());

        var error = assertThrows(AppException.class, () -> access.loadOwnedOrder(501L, "QTV-02"));

        assertEquals(ErrorCode.ORDER_NOT_FOUND, error.getErrorCode());
    }

    @Test
    void missingOrderCannotBeLocked() {
        when(orders.findLockedBySoDonHang("QTV-02")).thenReturn(Optional.empty());

        var error = assertThrows(AppException.class, () -> access.lockOwnedOrder(501L, "QTV-02"));

        assertEquals(ErrorCode.ORDER_NOT_FOUND, error.getErrorCode());
    }

    private DonHang ownedOrder() {
        var customer = new NguoiDung();
        customer.setMaNguoiDung(501L);
        var order = new DonHang();
        order.setNguoiDung(customer);
        return order;
    }
}
