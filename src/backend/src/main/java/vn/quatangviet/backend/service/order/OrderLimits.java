package vn.quatangviet.backend.service.order;

import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.MucGioHang;

import java.math.BigDecimal;
import java.util.List;

public final class OrderLimits {
    private static final BigDecimal LIMIT = new BigDecimal("10000000000");

    private OrderLimits() {}

    static int quantity(List<MucGioHang> items, int added) {
        long total = items.stream().mapToLong(MucGioHang::getSoLuong).sum() + added;
        if (total > Integer.MAX_VALUE || total < 0)
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Vui lòng giảm số hộp trong giỏ");
        return (int) total;
    }

    static int checkCart(List<MucGioHang> items, BigDecimal price, int delta) {
        int count = quantity(items, delta);
        BigDecimal gross = price.multiply(BigDecimal.valueOf(delta));
        for (var item : items) {
            gross = gross.add(item.getHopQua().getGiaCoBan().multiply(BigDecimal.valueOf(item.getSoLuong())));
        }
        if (delta > 0) check(gross);
        return count;
    }

    public static boolean fits(BigDecimal amount) {
        return amount.signum() >= 0 && amount.compareTo(LIMIT) < 0;
    }

    static void check(BigDecimal... amounts) {
        for (var amount : amounts) {
            if (!fits(amount))
                throw new AppException(ErrorCode.VALIDATION_ERROR, "Giá trị quá lớn, vui lòng chia đơn");
        }
    }
}
