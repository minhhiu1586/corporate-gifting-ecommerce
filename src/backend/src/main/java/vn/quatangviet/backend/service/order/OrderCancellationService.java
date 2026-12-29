package vn.quatangviet.backend.service.order;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.order.OrderCancelRequest;
import vn.quatangviet.backend.model.dto.order.OrderCancelResponse;
import vn.quatangviet.backend.model.entity.ChiTietDon;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;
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
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

@Service
public class OrderCancellationService {

    private static final int CANCEL_ABUSE_THRESHOLD = 3;
    private static final int CANCEL_ABUSE_HIGH_THRESHOLD = 5;

    private final OrderAccessService orderAccess;
    private final DonHangRepository orders;
    private final ChiTietDonRepository orderItems;
    private final DiemGiaoHangRepository shipments;
    private final ThanhToanRepository payments;
    private final HopQuaRepository products;
    private final VoucherService vouchers;
    private final GreetingQrService greetingQr;
    private final SecurityAuditService auditService;
    private final RefundService refunds;

    public OrderCancellationService(
            OrderAccessService orderAccess,
            DonHangRepository orders,
            ChiTietDonRepository orderItems,
            ThanhToanRepository payments,
            HopQuaRepository products,
            VoucherService vouchers,
            GreetingQrService greetingQr,
            SecurityAuditService auditService,
            RefundService refunds) {
        this(orderAccess, orders, orderItems, null, payments, products, vouchers, greetingQr, auditService, refunds);
    }

    @Autowired
    public OrderCancellationService(
            OrderAccessService orderAccess,
            DonHangRepository orders,
            ChiTietDonRepository orderItems,
            DiemGiaoHangRepository shipments,
            ThanhToanRepository payments,
            HopQuaRepository products,
            VoucherService vouchers,
            GreetingQrService greetingQr,
            SecurityAuditService auditService,
            RefundService refunds) {
        this.orderAccess = orderAccess;
        this.orders = orders;
        this.orderItems = orderItems;
        this.shipments = shipments;
        this.payments = payments;
        this.products = products;
        this.vouchers = vouchers;
        this.greetingQr = greetingQr;
        this.auditService = auditService;
        this.refunds = refunds;
    }

    @Transactional
    public OrderCancelResponse cancelOrder(Long userId, String orderCode, OrderCancelRequest request) {
        return cancelOrder(userId, orderCode, request, null);
    }

    @Transactional
    public OrderCancelResponse cancelOrder(Long userId, String orderCode, OrderCancelRequest request, String clientIp) {
        DonHang order = orderAccess.lockOwnedOrder(userId, orderCode);
        if (!order.getTrangThai().choPhepKhachTuHuy()) {
            String message = switch (order.getTrangThai()) {
                case SHIPPING -> "Đơn đang giao, bạn không thể hủy";
                case DELIVERED -> "Đơn đã giao, bạn không thể hủy";
                case CANCELLED -> "Đơn hàng này đã được hủy";
                default -> "Đơn đang chuẩn bị quà, không thể tự hủy";
            };
            throw new AppException(ErrorCode.ORDER_CANCEL_LOCKED, message);
        }

        boolean wasPaid = order.getTrangThai() == TrangThaiDon.PAID;
        cancelAndRestoreStock(order, request.lyDoHuy().trim());

        if (wasPaid) {
            refunds.requestForCancelledOrder(order, clientIp);
            greetingQr.deactivateForOrder(order.getMaDonHang());
        }

        recordFrequentCancellations(order, userId, clientIp);

        return new OrderCancelResponse(
                order.getSoDonHang(),
                order.getTrangThai().name().toLowerCase(Locale.ROOT)
        );
    }

    @Transactional
    public void expireUnpaidOrder(Long orderId, List<String> closedCodes) {
        DonHang order = orders.findLockedByMaDonHang(orderId).orElse(null);
        if (order == null || order.getTrangThai() != TrangThaiDon.PENDING
                || LocalDateTime.now().isBefore(order.hanThanhToan())) {
            return;
        }

        List<ThanhToan> attempts = payments.findByDonHang_MaDonHangOrderByMaThanhToanAsc(orderId);
        if (!closedCodes.equals(attempts.stream().map(ThanhToan::getMaGiaoDich).toList())) {
            return;
        }
        for (ThanhToan payment : attempts) {
            if (!List.of("PENDING", "FAILED").contains(payment.getTrangThai())
                    || payment.getThoiDiemThanhToan() != null
                    || payment.getSoTien().compareTo(order.getTongThanhToan()) != 0) {
                return;
            }
        }
        attempts.forEach(payment -> payment.setTrangThai("FAILED"));
        order.setHuyTuDong(true);
        cancelAndRestoreStock(order, "Đã hết thời hạn thanh toán");
    }

    private void cancelAndRestoreStock(DonHang order, String reason) {
        order.setTrangThai(TrangThaiDon.CANCELLED);
        order.setLyDoHuy(reason);
        order.setThoiDiemHuy(LocalDateTime.now());
        orders.save(order);
        if (shipments != null) {
            shipments.updateStatusByOrderId(order.getMaDonHang(), TrangThaiDon.CANCELLED.name());
        }

        List<ChiTietDon> lines = orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(order.getMaDonHang());
        Map<Long, Integer> quantitiesByProduct = new TreeMap<>();
        for (ChiTietDon line : lines) {
            quantitiesByProduct.merge(line.getHopQua().getMaHopQua(), line.getSoLuong(), Integer::sum);
        }
        quantitiesByProduct.forEach(products::incrementStock);
        if (order.getMaGiamGia() != null && order.getMaGiamGia().getMaVoucher() != null) {
            vouchers.returnUsage(order.getMaGiamGia().getMaVoucher());
        }
    }

    private void recordFrequentCancellations(DonHang order, Long userId, String clientIp) {
        long count = orders.countCustomerCancellations(userId, order.getThoiDiemHuy().minusHours(24));
        if (count >= CANCEL_ABUSE_THRESHOLD) {
            String severity = count >= CANCEL_ABUSE_HIGH_THRESHOLD ? "HIGH" : "MEDIUM";
            auditService.recordEvent(order.getNguoiDung(), "ORDER_CANCEL_ABUSE", severity,
                    "/api/v1/orders/" + order.getSoDonHang() + "/cancel", clientIp,
                    "Hủy " + count + " đơn hàng trong 24 giờ gần nhất");
        }
    }
}
