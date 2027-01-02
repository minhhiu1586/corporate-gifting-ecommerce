package vn.quatangviet.backend.service.order;

import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.common.PaginationMeta;
import vn.quatangviet.backend.model.dto.order.AdminOrderPageResult;
import vn.quatangviet.backend.model.dto.order.AdminOrderStatusRequest;
import vn.quatangviet.backend.model.dto.order.AdminOrderStatusResponse;
import vn.quatangviet.backend.model.dto.order.AdminOrderSummaryResponse;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class AdminOrderService {

    private final DonHangRepository orders;
    private final DiemGiaoHangRepository shipments;
    private final NguoiDungRepository users;
    private final SecurityAuditService auditService;

    public AdminOrderService(
            DonHangRepository orders,
            NguoiDungRepository users,
            SecurityAuditService auditService) {
        this(orders, null, users, auditService);
    }

    @Autowired
    public AdminOrderService(
            DonHangRepository orders,
            DiemGiaoHangRepository shipments,
            NguoiDungRepository users,
            SecurityAuditService auditService) {
        this.orders = orders;
        this.shipments = shipments;
        this.users = users;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public AdminOrderPageResult listOrders(
            String status,
            String q,
            LocalDate from,
            LocalDate to,
            Integer page,
            Integer limit) {
        int safePage = page == null || page < 1 ? 1 : page;
        int safeLimit = limit == null || limit < 1 ? 12 : Math.min(limit, 50);
        if (from != null && to != null && from.isAfter(to)) {
            throw AppException.forField(ErrorCode.INVALID_DATE_RANGE, "to", "Ngày kết thúc không được trước ngày bắt đầu");
        }
        TrangThaiDon filter = status == null || status.isBlank() ? null : parseStatus(status, "status");

        Specification<DonHang> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filter != null) {
                predicates.add(cb.equal(root.get("trangThai"), filter));
            }
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("soDonHang")), pattern),
                        cb.like(cb.lower(root.get("nguoiDung").get("hoTen")), pattern),
                        cb.like(cb.lower(root.get("nguoiDung").get("email")), pattern)
                ));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("ngayTao"), from.atStartOfDay()));
            }
            if (to != null) {
                predicates.add(cb.lessThan(root.get("ngayTao"), to.plusDays(1).atStartOfDay()));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        PageRequest pageable = PageRequest.of(safePage - 1, safeLimit, Sort.by(Sort.Order.desc("ngayTao")));
        Page<DonHang> result = orders.findAll(spec, pageable);

        List<AdminOrderSummaryResponse> items = result.getContent().stream()
                .map(o -> new AdminOrderSummaryResponse(
                        o.getMaDonHang(),
                        o.getSoDonHang(),
                        o.getNguoiDung().getHoTen(),
                        o.getNguoiDung().getEmail(),
                        o.getTongThanhToan(),
                        o.getTrangThai().name().toLowerCase(Locale.ROOT),
                        o.getNgayTao(),
                        o.getLyDoHuy(),
                        o.isHuyTuDong()))
                .toList();
        PaginationMeta meta = new PaginationMeta(safePage, safeLimit, result.getTotalElements(), result.getTotalPages());
        return new AdminOrderPageResult(items, meta);
    }

    @Transactional
    public AdminOrderStatusResponse updateStatus(
            String orderCode,
            AdminOrderStatusRequest request,
            Long adminId,
            String clientIp) {
        DonHang order = orders.findLockedBySoDonHang(orderCode.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        TrangThaiDon next = parseStatus(request.trangThai(), "trangThai");

        validateTransition(order.getTrangThai(), next);

        order.setTrangThai(next);
        orders.save(order);
        if (shipments != null) {
            shipments.updateStatusByOrderId(order.getMaDonHang(), next.name());
        }

        NguoiDung admin = adminId != null ? users.findById(adminId).orElse(null) : null;
        auditService.recordEvent(
                admin,
                "ADMIN_ACTION",
                "LOW",
                "/api/v1/admin/orders/" + order.getSoDonHang() + "/status",
                clientIp,
                "Chuyển trạng thái đơn " + order.getSoDonHang() + " sang " + next.name()
        );

        return new AdminOrderStatusResponse(
                order.getSoDonHang(),
                next.name().toLowerCase(Locale.ROOT)
        );
    }

    private void validateTransition(TrangThaiDon current, TrangThaiDon next) {
        String message = switch (current) {
            case PENDING -> "Vui lòng chờ xác nhận thanh toán";
            case PAID -> next == TrangThaiDon.PREPARING ? null : "Hãy chuyển đơn sang bước chuẩn bị quà";
            case PREPARING -> next == TrangThaiDon.SHIPPING ? null : "Hãy chuyển đơn sang trạng thái đang giao";
            case SHIPPING -> next == TrangThaiDon.DELIVERED ? null : "Chỉ có thể xác nhận đã giao hàng";
            case DELIVERED -> "Đơn hàng này đã giao thành công";
            case CANCELLED -> "Không thể cập nhật đơn đã hủy";
        };
        if (message != null) {
            throw AppException.forField(ErrorCode.INVALID_ORDER_STATUS, "trangThai", message);
        }
    }

    private TrangThaiDon parseStatus(String raw, String field) {
        try {
            return TrangThaiDon.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw AppException.forField(ErrorCode.INVALID_ORDER_STATUS, field, "Vui lòng chọn lại trạng thái đơn hàng");
        }
    }
}
