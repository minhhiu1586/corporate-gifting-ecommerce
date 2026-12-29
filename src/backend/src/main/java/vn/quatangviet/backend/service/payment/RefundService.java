package vn.quatangviet.backend.service.payment;

import org.springframework.stereotype.Service;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;

@Service
public class RefundService {

    private final ThanhToanRepository payments;
    private final SecurityAuditService audit;

    public RefundService(ThanhToanRepository payments, SecurityAuditService audit) {
        this.payments = payments;
        this.audit = audit;
    }

    public void requestForCancelledOrder(DonHang order, String clientIp) {
        String endpoint = "/api/v1/orders/" + order.getSoDonHang() + "/cancel";
        for (ThanhToan payment : payments.findByDonHang_MaDonHangAndTrangThai(order.getMaDonHang(), "PAID")) {
            requestRefund(payment, endpoint, clientIp);
        }
    }

    void requestRefund(ThanhToan payment, String endpoint, String clientIp) {
        DonHang order = payment.getDonHang();
        payment.setTrangThai("REFUND_PENDING");
        payments.save(payment);
        String details = "Cần hoàn %s VND cho đơn %s (%s), giao dịch %s".formatted(
                payment.getSoTien().toPlainString(), order.getSoDonHang(), order.getTrangThai(), payment.getMaGiaoDich());
        audit.recordEvent(order.getNguoiDung(), "PAYMENT_REFUND_REQUIRED", "HIGH", endpoint, clientIp, details);
    }
}
