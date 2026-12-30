package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.Test;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.model.entity.MucGioHang;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class OrderLimitsTest {
    @Test
    void checksEveryDatabaseAmountEvenAfterDiscounts() {
        OrderLimits.check(new BigDecimal("9999999999"));
        assertThrows(AppException.class, () -> OrderLimits.check(new BigDecimal("20000000000"), BigDecimal.ONE));
        assertThrows(AppException.class, () -> OrderLimits.check(BigDecimal.ONE, new BigDecimal("10000000000")));
    }

    @Test
    void preventsOverflowAcrossDifferentBoxes() {
        var item = new MucGioHang();
        item.setSoLuong(Integer.MAX_VALUE);
        assertThrows(AppException.class, () -> OrderLimits.quantity(List.of(item), 1));
    }
}
