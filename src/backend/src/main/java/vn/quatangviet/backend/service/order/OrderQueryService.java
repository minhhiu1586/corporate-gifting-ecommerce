package vn.quatangviet.backend.service.order;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.common.PaginationMeta;
import vn.quatangviet.backend.model.dto.design.GreetingQrDto;
import vn.quatangviet.backend.model.dto.order.OrderDetailResponse;
import vn.quatangviet.backend.model.dto.order.OrderItemDetailDto;
import vn.quatangviet.backend.model.dto.order.OrderListResponse;
import vn.quatangviet.backend.model.dto.order.OrderPageResult;
import vn.quatangviet.backend.model.dto.order.OrderPaymentSummaryDto;
import vn.quatangviet.backend.model.dto.order.OrderShipmentDetailDto;
import vn.quatangviet.backend.model.dto.order.OrderSummaryResponse;
import vn.quatangviet.backend.model.dto.order.ShipmentLineDetail;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.PhanBoGiaoHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.design.GreetingQrService;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class OrderQueryService {

    private final OrderAccessService orderAccess;
    private final DonHangRepository orders;
    private final ChiTietDonRepository orderItems;
    private final DiemGiaoHangRepository shipments;
    private final PhanBoGiaoHangRepository allocations;
    private final ThanhToanRepository payments;
    private final GreetingQrService greetingQr;

    public OrderQueryService(
            OrderAccessService orderAccess,
            DonHangRepository orders,
            ChiTietDonRepository orderItems,
            DiemGiaoHangRepository shipments,
            PhanBoGiaoHangRepository allocations,
            ThanhToanRepository payments,
            GreetingQrService greetingQr) {
        this.orderAccess = orderAccess;
        this.orders = orders;
        this.orderItems = orderItems;
        this.shipments = shipments;
        this.allocations = allocations;
        this.payments = payments;
        this.greetingQr = greetingQr;
    }

    public OrderPageResult listUserOrders(Long userId, String status, Integer page, Integer limit) {
        int safePage = page == null || page < 1 ? 1 : page;
        int safeLimit = limit == null || limit < 1 ? 12 : Math.min(limit, 50);
        PageRequest pageable = PageRequest.of(safePage - 1, safeLimit);

        Page<DonHang> result;
        if (status != null && !status.isBlank()) {
            TrangThaiDon parsed = parseStatus(status);
            result = orders.findByNguoiDung_MaNguoiDungAndTrangThaiOrderByNgayTaoDesc(userId, parsed, pageable);
        } else {
            result = orders.findByNguoiDung_MaNguoiDungOrderByNgayTaoDesc(userId, pageable);
        }

        List<OrderSummaryResponse> items = result.getContent().stream()
                .map(o -> new OrderSummaryResponse(
                        o.getMaDonHang(),
                        o.getSoDonHang(),
                        o.getTongThanhToan(),
                        o.getTrangThai().name().toLowerCase(Locale.ROOT),
                        o.getNgayTao()))
                .toList();
        PaginationMeta meta = new PaginationMeta(safePage, safeLimit, result.getTotalElements(), result.getTotalPages());
        return new OrderPageResult(new OrderListResponse(items), meta);
    }

    public OrderDetailResponse getOrderDetail(Long userId, String orderCode) {
        DonHang order = orderAccess.loadOwnedOrder(userId, orderCode);
        return toOrderDetailResponse(order);
    }

    public OrderDetailResponse getAdminOrderDetail(String orderCode) {
        DonHang order = orders.findBySoDonHang(orderCode.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        return toOrderDetailResponse(order);
    }

    private OrderDetailResponse toOrderDetailResponse(DonHang order) {
        return new OrderDetailResponse(
                order.getMaDonHang(),
                order.getSoDonHang(),
                order.getTrangThai().name().toLowerCase(Locale.ROOT),
                order.getTamTinh(),
                order.getGiamTheoSoLuong(),
                order.getGiamVoucher(),
                order.getTongPhuPhiPremium(),
                order.getMienPhiPremium(),
                order.getTongPhiShip(),
                order.getTongThanhToan(),
                order.getXuatHoaDonVat(),
                order.getTenCongTyVat(),
                order.getMaSoThueVat(),
                order.getLyDoHuy(),
                order.getNgayTao(),
                order.getTrangThai().choPhepKhachTuHuy(),
                itemDetails(order.getMaDonHang()),
                shipmentDetails(order.getMaDonHang()),
                paymentSummary(order)
        );
    }

    private List<OrderItemDetailDto> itemDetails(Long orderId) {
        var lines = orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(orderId);
        Map<Long, GreetingQrDto> images = lines.stream().anyMatch(line -> line.getThietKeCaNhan() != null)
                ? greetingQr.imagesByDesign(orderId) : Map.of();
        return lines.stream().map(line -> OrderItemDetailDto.from(line, images)).toList();
    }

    private List<OrderShipmentDetailDto> shipmentDetails(Long orderId) {
        var byShipment = allocationDetails(orderId);
        return shipments
                .findByDonHang_MaDonHangOrderByMaDiemGiaoAsc(orderId)
                .stream()
                .map(s -> new OrderShipmentDetailDto(
                        s.getMaDiemGiao(),
                        s.getTenNguoiNhan(),
                        s.getSdtNguoiNhan(),
                        s.getDiaChiChiTiet(),
                        s.getPhuongXa(),
                        s.getQuanHuyen(),
                        s.getTinhThanh(),
                        s.getKhoangCachKm(),
                        s.getSoHopGiao(),
                        s.getPhiVanChuyen(),
                        s.getMaVanDon(),
                        s.getTrangThaiGiao(),
                        byShipment.getOrDefault(s.getMaDiemGiao(), List.of())))
                .toList();
    }

    private OrderPaymentSummaryDto paymentSummary(DonHang order) {
        String paymentStatus = order.getTrangThai() == TrangThaiDon.CANCELLED ? "REFUND_PENDING" : "PAID";
        return payments
                .findFirstByDonHang_MaDonHangAndTrangThaiOrderByNgayTaoDesc(order.getMaDonHang(), paymentStatus)
                .or(() -> payments.findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(order.getMaDonHang()))
                .map(this::toPaymentSummary)
                .orElse(null);
    }

    private Map<Long, List<ShipmentLineDetail>> allocationDetails(Long orderId) {
        Map<Long, List<ShipmentLineDetail>> byShipment = new HashMap<>();
        for (var row : allocations.findForOrder(orderId)) {
            var detail = new ShipmentLineDetail(row.getDongDon().getMaDongDon(), row.getSoLuong());
            byShipment.computeIfAbsent(row.getDiemGiao().getMaDiemGiao(), id -> new ArrayList<>()).add(detail);
        }
        return byShipment;
    }

    private TrangThaiDon parseStatus(String raw) {
        try {
            return TrangThaiDon.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw AppException.forField(ErrorCode.INVALID_ORDER_STATUS, "status", "Vui lòng chọn lại trạng thái đơn hàng");
        }
    }

    private OrderPaymentSummaryDto toPaymentSummary(ThanhToan p) {
        return new OrderPaymentSummaryDto(
                p.getCongThanhToan(),
                p.getMaGiaoDich(),
                p.getSoTien(),
                p.getTrangThai(),
                p.getMaXacThucPdf(),
                p.getThoiDiemThanhToan()
        );
    }
}
