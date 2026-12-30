package vn.quatangviet.backend.service.order;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Limit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.payment.PaymentGateway;
import vn.quatangviet.backend.service.payment.PaymentLinkState;
import vn.quatangviet.backend.service.payment.PaymentService;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class OrderExpiryScheduler {

    private static final Logger log = LoggerFactory.getLogger(OrderExpiryScheduler.class);
    private static final int BATCH_SIZE = 50;

    private final DonHangRepository orders;
    private final ThanhToanRepository payments;
    private final PaymentGateway gateway;
    private final PaymentService service;
    private final OrderCancellationService cancellations;

    public OrderExpiryScheduler(DonHangRepository orders, ThanhToanRepository payments,
                                PaymentGateway gateway, OrderCancellationService cancellations, PaymentService service) {
        this.service = service;
        this.orders = orders;
        this.payments = payments;
        this.gateway = gateway;
        this.cancellations = cancellations;
    }

    @Scheduled(cron = "0 * * * * *")
    public void expireOrders() {
        LocalDateTime cutoff = LocalDateTime.now().minus(DonHang.THOI_GIAN_GIU_HANG);
        long afterId = 0;
        List<Long> ids;
        do {
            ids = orders.findExpiredOrderIds(cutoff, afterId, Limit.of(BATCH_SIZE));
            for (Long id : ids) {
                try {
                    checkPaymentAndExpire(id);
                } catch (RuntimeException ex) {
                    log.warn("Sẽ kiểm tra lại đơn {} ở lượt sau ({})", id, ex.getClass().getSimpleName());
                }
                afterId = id;
            }
        } while (ids.size() == BATCH_SIZE);
    }

    private void checkPaymentAndExpire(Long orderId) {
        List<ThanhToan> attempts = payments.findByDonHang_MaDonHangOrderByMaThanhToanAsc(orderId);
        boolean allClosed = true;
        for (ThanhToan payment : attempts) {
            if (!"PAYOS".equals(payment.getCongThanhToan()) || !"VND".equals(payment.getDonViTienTe())) {
                allClosed = false;
                continue;
            }
            var state = gateway.linkState(payment);
            if (state == PaymentLinkState.PAID) service.reconcileVerifiedPayment(payment);
            if (state != PaymentLinkState.CLOSED_UNPAID) allClosed = false;
        }
        if (!allClosed) return;
        cancellations.expireUnpaidOrder(orderId, attempts.stream().map(ThanhToan::getMaGiaoDich).toList());
    }
}
