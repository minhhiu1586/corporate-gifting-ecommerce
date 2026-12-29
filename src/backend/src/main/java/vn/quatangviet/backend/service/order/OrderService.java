package vn.quatangviet.backend.service.order;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.common.PaginationMeta;
import vn.quatangviet.backend.model.dto.order.CartItemDto;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.model.dto.order.OrderCancelRequest;
import vn.quatangviet.backend.model.dto.order.OrderCancelResponse;
import vn.quatangviet.backend.model.dto.order.OrderCreateRequest;
import vn.quatangviet.backend.model.dto.order.OrderCreateResponse;
import vn.quatangviet.backend.model.dto.order.OrderDetailResponse;
import vn.quatangviet.backend.model.dto.order.OrderItemDetailDto;
import vn.quatangviet.backend.model.dto.order.OrderListResponse;
import vn.quatangviet.backend.model.dto.order.OrderPageResult;
import vn.quatangviet.backend.model.dto.order.OrderPaymentSummaryDto;
import vn.quatangviet.backend.model.dto.order.OrderShipmentDetailDto;
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.dto.order.OrderSummaryResponse;
import vn.quatangviet.backend.model.entity.ChiTietDon;
import vn.quatangviet.backend.model.entity.DiemGiaoHang;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.order.BanNhapDatHangRepository;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;
import vn.quatangviet.backend.service.common.TaxCodeValidator;
import vn.quatangviet.backend.service.marketing.VoucherService;
import vn.quatangviet.backend.service.payment.RefundService;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;

@Service
public class OrderService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final int CANCEL_ABUSE_THRESHOLD = 3;
    private static final int CANCEL_ABUSE_HIGH_THRESHOLD = 5;
    private static final DateTimeFormatter DATE_CODE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final DonHangRepository orders;
    private final ChiTietDonRepository orderItems;
    private final DiemGiaoHangRepository shipments;
    private final ThanhToanRepository payments;
    private final MucGioHangRepository cartItems;
    private final BanNhapDatHangRepository drafts;
    private final HopQuaRepository products;
    private final VoucherService vouchers;
    private final MaQrLoiChucRepository qrCodes;
    private final NguoiDungRepository users;
    private final PricingCalculator pricing;
    private final ShippingCalculator shipping;
    private final SecurityAuditService auditService;
    private final RefundService refunds;

    public OrderService(
            DonHangRepository orders,
            ChiTietDonRepository orderItems,
            DiemGiaoHangRepository shipments,
            ThanhToanRepository payments,
            MucGioHangRepository cartItems,
            BanNhapDatHangRepository drafts,
            HopQuaRepository products,
            VoucherService vouchers,
            MaQrLoiChucRepository qrCodes,
            NguoiDungRepository users,
            PricingCalculator pricing,
            ShippingCalculator shipping,
            SecurityAuditService auditService,
            RefundService refunds) {
        this.orders = orders;
        this.orderItems = orderItems;
        this.shipments = shipments;
        this.payments = payments;
        this.cartItems = cartItems;
        this.drafts = drafts;
        this.products = products;
        this.vouchers = vouchers;
        this.qrCodes = qrCodes;
        this.users = users;
        this.pricing = pricing;
        this.shipping = shipping;
        this.auditService = auditService;
        this.refunds = refunds;
    }

    @Transactional
    public OrderCreateResponse createOrder(Long userId, OrderCreateRequest request) {
        NguoiDung user = users.findLockedByMaNguoiDung(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        List<MucGioHang> userCart = cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(userId);
        if (userCart.isEmpty()) {
            throw new AppException(ErrorCode.CART_EMPTY);
        }

        validateInvoice(request);
        validateShipmentQuantities(userCart, request.shipments());

        Map<Long, Integer> requiredByProduct = new TreeMap<>();
        for (MucGioHang item : userCart) {
            requiredByProduct.merge(item.getHopQua().getMaHopQua(), item.getSoLuong(), Integer::sum);
        }
        for (Map.Entry<Long, Integer> entry : requiredByProduct.entrySet()) {
            int updated = products.decrementStockIfAvailable(entry.getKey(), entry.getValue());
            if (updated == 0) {
                var product = products.findLockedByMaHopQua(entry.getKey())
                        .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
                StockValidator.checkAvailable(product);
                throw new AppException(ErrorCode.OUT_OF_STOCK,
                        product.getTenHopQua() + " chỉ còn " + product.getTonKho() + " hộp");
            }
        }

        CartResponse priced = pricing.calculateCart(userCart);

        MaGiamGia appliedVoucher = null;
        BigDecimal voucherDiscount = BigDecimal.ZERO;
        if (!isBlank(request.maVoucher())) {
            appliedVoucher = vouchers.claimForOrder(request.maVoucher(), priced.tamTinh());
            voucherDiscount = VoucherService.calculateDiscountAmount(appliedVoucher, priced.tamTinh());
        }

        BigDecimal totalShipping = BigDecimal.ZERO;
        List<DiemGiaoHang> shipmentEntities = new ArrayList<>();
        for (OrderShipmentRequest shipReq : request.shipments()) {
            BigDecimal distance = shipping.haversineKm(
                    shipReq.viDo().doubleValue(), shipReq.kinhDo().doubleValue());
            BigDecimal fee = shipping.calculateFee(distance, shipReq.soHopGiao());
            totalShipping = totalShipping.add(fee);

            DiemGiaoHang entity = new DiemGiaoHang();
            entity.setTenNguoiNhan(shipReq.tenNguoiNhan());
            entity.setSdtNguoiNhan(shipReq.sdtNguoiNhan());
            entity.setDiaChiChiTiet(shipReq.diaChiChiTiet());
            entity.setPhuongXa(trimToNull(shipReq.phuongXa()));
            entity.setQuanHuyen(trimToNull(shipReq.quanHuyen()));
            entity.setTinhThanh(shipReq.tinhThanh());
            entity.setViDo(shipReq.viDo());
            entity.setKinhDo(shipReq.kinhDo());
            entity.setKhoangCachKm(distance);
            entity.setSoHopGiao(shipReq.soHopGiao());
            entity.setPhiVanChuyen(fee);
            entity.setTrangThaiGiao("PENDING");
            shipmentEntities.add(entity);
        }

        BigDecimal grandTotal = priced.tamTinh()
                .subtract(priced.giamTheoSoLuong())
                .subtract(voucherDiscount)
                .add(priced.tongPhuPhiPremium())
                .add(totalShipping)
                .max(BigDecimal.ZERO);

        DonHang order = new DonHang();
        order.setNguoiDung(user);
        order.setMaGiamGia(appliedVoucher);
        order.setSoDonHang(generateOrderCode());
        order.setTamTinh(priced.tamTinh());
        order.setGiamTheoSoLuong(priced.giamTheoSoLuong());
        order.setGiamVoucher(voucherDiscount);
        order.setTongPhuPhiPremium(priced.tongPhuPhiPremium());
        order.setMienPhiPremium(priced.mienPhiPremium());
        order.setTongPhiShip(totalShipping);
        order.setTongThanhToan(grandTotal);
        order.setXuatHoaDonVat(Boolean.TRUE.equals(request.xuatHoaDonVat()));
        order.setTenCongTyVat(trimToNull(request.tenCongTyVat()));
        order.setMaSoThueVat(TaxCodeValidator.normalize(trimToNull(request.maSoThueVat())));
        order.setNguonUtm(trimToNull(request.nguonUtm()));
        order.setTrangThai(TrangThaiDon.PENDING);

        DonHang savedOrder = orders.save(order);

        List<Long> linkedDesignIds = new ArrayList<>();
        for (int i = 0; i < userCart.size(); i++) {
            MucGioHang cartItem = userCart.get(i);
            CartItemDto dto = priced.items().get(i);

            ChiTietDon detail = new ChiTietDon();
            detail.setDonHang(savedOrder);
            detail.setHopQua(cartItem.getHopQua());
            detail.setThietKeCaNhan(cartItem.getThietKeCaNhan());
            detail.setTenHopQuaLucDat(cartItem.getHopQua().getTenHopQua());
            detail.setSoLuong(cartItem.getSoLuong());
            detail.setDonGia(dto.donGia());
            detail.setPhanTramGiam(dto.phanTramGiam());
            detail.setPhuPhiPremium(priced.mienPhiPremium() ? BigDecimal.ZERO : dto.phuPhiPremium());
            BigDecimal lineNet = dto.donGia().multiply(BigDecimal.valueOf(cartItem.getSoLuong()))
                    .multiply(HUNDRED.subtract(dto.phanTramGiam()))
                    .divide(HUNDRED, 2, RoundingMode.HALF_UP)
                    .add(detail.getPhuPhiPremium());
            detail.setThanhTien(lineNet);
            orderItems.save(detail);

            if (cartItem.getThietKeCaNhan() != null) {
                linkedDesignIds.add(cartItem.getThietKeCaNhan().getMaThietKe());
            }
        }

        for (DiemGiaoHang shipEntity : shipmentEntities) {
            shipEntity.setDonHang(savedOrder);
        }
        shipments.saveAll(shipmentEntities);

        if (!linkedDesignIds.isEmpty()) {
            List<MaQrLoiChuc> linkedQrs = qrCodes.findByThietKeCaNhan_MaThietKeIn(linkedDesignIds);
            for (MaQrLoiChuc qr : linkedQrs) {
                qr.setDonHang(savedOrder);
            }
            qrCodes.saveAll(linkedQrs);
        }

        cartItems.deleteAll(userCart);
        drafts.deleteForUser(userId);

        return new OrderCreateResponse(
                savedOrder.getMaDonHang(),
                savedOrder.getSoDonHang(),
                savedOrder.getTrangThai().name().toLowerCase(Locale.ROOT),
                savedOrder.getTongThanhToan()
        );
    }

    @Transactional(readOnly = true)
    public OrderPageResult listUserOrders(Long userId, String status, Integer page, Integer limit) {
        int safePage = page == null || page < 1 ? 1 : page;
        int safeLimit = limit == null || limit < 1 ? 12 : Math.min(limit, 50);
        PageRequest pageable = PageRequest.of(safePage - 1, safeLimit);

        Page<DonHang> result;
        if (!isBlank(status)) {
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

    @Transactional(readOnly = true)
    public OrderDetailResponse getOrderDetail(Long userId, String orderCode) {
        DonHang order = loadOwnedOrder(userId, orderCode);
        List<OrderItemDetailDto> itemDtos = orderItems
                .findByDonHang_MaDonHangOrderByMaDongDonAsc(order.getMaDonHang())
                .stream()
                .map(d -> new OrderItemDetailDto(
                        d.getMaDongDon(),
                        d.getHopQua().getMaHopQua(),
                        d.getThietKeCaNhan() != null ? d.getThietKeCaNhan().getMaThietKe() : null,
                        d.getTenHopQuaLucDat(),
                        d.getSoLuong(),
                        d.getDonGia(),
                        d.getPhanTramGiam(),
                        d.getPhuPhiPremium(),
                        d.getThanhTien()))
                .toList();
        List<OrderShipmentDetailDto> shipmentDtos = shipments
                .findByDonHang_MaDonHangOrderByMaDiemGiaoAsc(order.getMaDonHang())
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
                        s.getTrangThaiGiao()))
                .toList();
        String paymentStatus = order.getTrangThai() == TrangThaiDon.CANCELLED ? "REFUND_PENDING" : "PAID";
        OrderPaymentSummaryDto paymentDto = payments
                .findFirstByDonHang_MaDonHangAndTrangThaiOrderByNgayTaoDesc(order.getMaDonHang(), paymentStatus)
                .or(() -> payments.findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(order.getMaDonHang()))
                .map(this::toPaymentSummary)
                .orElse(null);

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
                itemDtos,
                shipmentDtos,
                paymentDto
        );
    }

    @Transactional
    public OrderCancelResponse cancelOrder(Long userId, String orderCode, OrderCancelRequest request) {
        return cancelOrder(userId, orderCode, request, null);
    }

    @Transactional
    public OrderCancelResponse cancelOrder(Long userId, String orderCode, OrderCancelRequest request, String clientIp) {
        DonHang order = lockOwnedOrder(userId, orderCode);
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
            List<MaQrLoiChuc> linkedQrs = qrCodes.findByDonHang_MaDonHang(order.getMaDonHang());
            for (MaQrLoiChuc qr : linkedQrs) {
                qr.setDaKichHoat(false);
            }
            qrCodes.saveAll(linkedQrs);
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

        List<ChiTietDon> lines = orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(order.getMaDonHang());
        for (ChiTietDon line : lines) {
            products.incrementStock(line.getHopQua().getMaHopQua(), line.getSoLuong());
        }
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

    public DonHang lockOwnedOrder(Long userId, String orderCode) {
        DonHang order = orders.findLockedBySoDonHang(orderCode.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        checkOwner(userId, order);
        return order;
    }

    public DonHang loadOwnedOrder(Long userId, String orderCode) {
        DonHang order = orders.findBySoDonHangIgnoreCase(orderCode.trim())
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        checkOwner(userId, order);
        return order;
    }

    private void checkOwner(Long userId, DonHang order) {
        if (!Objects.equals(order.getNguoiDung().getMaNguoiDung(), userId)) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
    }

    private void validateInvoice(OrderCreateRequest request) {
        if (!Boolean.TRUE.equals(request.xuatHoaDonVat())) {
            return;
        }
        Map<String, String> fields = new TreeMap<>();
        if (isBlank(request.tenCongTyVat())) {
            fields.put("tenCongTyVat", "Vui lòng nhập tên công ty");
        }
        if (isBlank(request.maSoThueVat())) {
            fields.put("maSoThueVat", "Vui lòng nhập mã số thuế");
        } else if (!TaxCodeValidator.isValid(request.maSoThueVat())) {
            fields.put("maSoThueVat", "Mã số thuế chưa đúng định dạng");
        }
        if (!fields.isEmpty()) {
            boolean missing = isBlank(request.tenCongTyVat()) || isBlank(request.maSoThueVat());
            throw new AppException(missing ? ErrorCode.VAT_INFO_REQUIRED : ErrorCode.VALIDATION_ERROR, fields);
        }
    }

    private void validateShipmentQuantities(List<MucGioHang> cart, List<OrderShipmentRequest> shipments) {
        long total = cart.stream().mapToLong(MucGioHang::getSoLuong).sum();
        long allocated = shipments.stream().mapToLong(OrderShipmentRequest::soHopGiao).sum();
        if (allocated != total) {
            String message = allocated < total
                    ? "Bạn còn " + (total - allocated) + " hộp chưa phân bổ"
                    : "Bạn đã phân bổ thừa " + (allocated - total) + " hộp";
            throw new AppException(ErrorCode.SHIPMENT_QTY_MISMATCH, message);
        }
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

    private String generateOrderCode() {
        int suffix = 1000 + RANDOM.nextInt(9000);
        return "QTV-" + LocalDate.now().format(DATE_CODE_FMT) + "-" + suffix;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
