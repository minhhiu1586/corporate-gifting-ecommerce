package vn.quatangviet.backend.service.order;

import org.springframework.stereotype.Service;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.repository.order.DonHangRepository;

import java.util.Locale;
import java.util.Objects;
import java.util.Optional;

@Service
public class OrderAccessService {

    private final DonHangRepository orders;

    public OrderAccessService(DonHangRepository orders) {
        this.orders = orders;
    }

    public DonHang loadOwnedOrder(Long userId, String orderCode) {
        return requireOwner(userId, orders.findBySoDonHangIgnoreCase(orderCode.trim()));
    }

    public DonHang lockOwnedOrder(Long userId, String orderCode) {
        String code = orderCode.trim().toUpperCase(Locale.ROOT);
        return requireOwner(userId, orders.findLockedBySoDonHang(code));
    }

    private DonHang requireOwner(Long userId, Optional<DonHang> result) {
        DonHang order = result.orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        if (!Objects.equals(order.getNguoiDung().getMaNguoiDung(), userId)) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
        return order;
    }
}
