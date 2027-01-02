package vn.quatangviet.backend.service.payment;

import org.springframework.stereotype.Service;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.order.OrderAccessService;

@Service
public class PaymentCheckService {
    private final OrderAccessService access;
    private final ThanhToanRepository payments;
    private final PaymentGateway gateway;
    private final PaymentService service;

    public PaymentCheckService(OrderAccessService access, ThanhToanRepository payments,
                               PaymentGateway gateway, PaymentService service) {
        this.access = access;
        this.payments = payments;
        this.gateway = gateway;
        this.service = service;
    }

    public boolean check(Long userId, String orderCode) {
        var order = access.loadOwnedOrder(userId, orderCode);
        if (order.getTrangThai() != TrangThaiDon.PENDING) return true;
        var attempts = payments.findByDonHang_MaDonHangOrderByMaThanhToanAsc(order.getMaDonHang());
        boolean uncertain = false;
        for (int i = attempts.size() - 1; i >= 0; i--) {
            var payment = attempts.get(i);
            if (!"PAYOS".equals(payment.getCongThanhToan()) || !"VND".equals(payment.getDonViTienTe())) continue;
            var state = gateway.linkState(payment);
            if (state == PaymentLinkState.PAID) {
                service.reconcileVerifiedPayment(payment);
                return true;
            }
            if (state == PaymentLinkState.UNCONFIRMED) uncertain = true;
        }
        if (uncertain) throw new AppException(ErrorCode.PAYMENT_UNAVAILABLE);
        return false;
    }
}
