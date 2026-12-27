package vn.quatangviet.backend.service.order;

import org.springframework.beans.factory.annotation.Autowired;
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
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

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
    private final HopQuaRepository products;
    private final MaGiamGiaRepository vouchers;
    private final MaQrLoiChucRepository qrCodes;
    private final NguoiDungRepository users;
    private final PricingCalculator pricing;
    private final ShippingCalculator shipping;
    private final SecurityAuditService auditService;

    public OrderService(
            DonHangRepository orders,
            ChiTietDonRepository orderItems,
            DiemGiaoHangRepository shipments,
            ThanhToanRepository payments,
            MucGioHangRepository cartItems,
            HopQuaRepository products,
            MaGiamGiaRepository vouchers,
            MaQrLoiChucRepository qrCodes,
            NguoiDungRepository users,
            PricingCalculator pricing,
            ShippingCalculator shipping) {
        this(orders, orderItems, shipments, payments, cartItems, products, vouchers, qrCodes, users, pricing, shipping, null);
    }

    @Autowired
    public OrderService(
            DonHangRepository orders,
            ChiTietDonRepository orderItems,
            DiemGiaoHangRepository shipments,
            ThanhToanRepository payments,
            MucGioHangRepository cartItems,
            HopQuaRepository products,
            MaGiamGiaRepository vouchers,
            MaQrLoiChucRepository qrCodes,
            NguoiDungRepository users,
            PricingCalculator pricing,
            ShippingCalculator shipping,
            SecurityAuditService auditService) {
        this.orders = orders;
        this.orderItems = orderItems;
        this.shipments = shipments;
        this.payments = payments;
        this.cartItems = cartItems;
        this.products = products;
        this.vouchers = vouchers;
        this.qrCodes = qrCodes;
        this.users = users;
        this.pricing = pricing;
        this.shipping = shipping;
        this.auditService = auditService;
    }

    @Transactional
    public OrderCreateResponse createOrder(Long userId, OrderCreateRequest request) {
        NguoiDung user = users.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        List<MucGioHang> userCart = cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(userId);
        if (userCart.isEmpty()) {
            throw new AppException(ErrorCode.CART_EMPTY);
        }

        if (Boolean.TRUE.equals(request.xuatHoaDonVat())) {
            if (isBlank(request.tenCongTyVat()) || isBlank(request.maSoThueVat())) {
                throw new AppException(ErrorCode.VAT_INFO_REQUIRED);
            }
        }

        int totalCartBoxes = userCart.stream().mapToInt(MucGioHang::getSoLuong).sum();
        int totalShipmentBoxes = request.shipments().stream()
                .mapToInt(OrderShipmentRequest::soHopGiao)
                .sum();
        if (totalShipmentBoxes != totalCartBoxes) {
            throw new AppException(ErrorCode.SHIPMENT_QTY_MISMATCH);
        }

        Map<Long, Integer> requiredByProduct = new HashMap<>();
        for (MucGioHang item : userCart) {
            requiredByProduct.merge(item.getHopQua().getMaHopQua(), item.getSoLuong(), Integer::sum);
        }
        for (Map.Entry<Long, Integer> entry : requiredByProduct.entrySet()) {
            int updated = products.decrementStockIfAvailable(entry.getKey(), entry.getValue());
            if (updated == 0) {
                if (!products.existsById(entry.getKey())) {
                    throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
                }
                throw new AppException(ErrorCode.OUT_OF_STOCK);
            }
        }

        CartResponse priced = pricing.calculateCart(userCart);

        MaGiamGia appliedVoucher = null;
        BigDecimal voucherDiscount = BigDecimal.ZERO;
        if (!isBlank(request.maVoucher())) {
            appliedVoucher = resolveValidVoucher(request.maVoucher().trim(), priced.tamTinh());
            voucherDiscount = calculateVoucherDiscount(appliedVoucher, priced.tamTinh());
            int claimed = vouchers.incrementUsageIfAvailable(appliedVoucher.getMaVoucher());
            if (claimed == 0) {
                throw new AppException(ErrorCode.INVALID_VOUCHER);
            }
        }

        BigDecimal totalShipping = BigDecimal.ZERO;
        List<DiemGiaoHang> shipmentEntities = new ArrayList<>();
        for (OrderShipmentRequest shipReq : request.shipments()) {
            BigDecimal distance = shipping.haversineKm(
                    shipReq.viDo().doubleValue(), shipReq.kinhDo().doubleValue());
            BigDecimal fee = shipping.calculateFee(distance, shipReq.soHopGiao());
            totalShipping = totalShipping.add(fee);

            DiemGiaoHang entity = new DiemGiaoHang();
            entity.setTenNguoiNhan(shipReq.tenNguoiNhan().trim());
            entity.setSdtNguoiNhan(shipReq.sdtNguoiNhan().trim());
            entity.setDiaChiChiTiet(shipReq.diaChiChiTiet().trim());
            entity.setPhuongXa(trimToNull(shipReq.phuongXa()));
            entity.setQuanHuyen(trimToNull(shipReq.quanHuyen()));
            entity.setTinhThanh(shipReq.tinhThanh().trim());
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
        order.setMaSoThueVat(trimToNull(request.maSoThueVat()));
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

        cartItems.deleteByNguoiDung_MaNguoiDung(userId);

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
        OrderPaymentSummaryDto paymentDto = payments
                .findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(order.getMaDonHang())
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
        DonHang order = loadOwnedOrder(userId, orderCode);
        if (!order.getTrangThai().choPhepKhachTuHuy()) {
            throw new AppException(ErrorCode.ORDER_CANCEL_LOCKED);
        }

        boolean wasPaid = order.getTrangThai() == TrangThaiDon.PAID;
        order.setTrangThai(TrangThaiDon.CANCELLED);
        order.setLyDoHuy(request.lyDoHuy().trim());
        orders.save(order);

        List<ChiTietDon> lines = orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(order.getMaDonHang());
        for (ChiTietDon line : lines) {
            HopQua product = line.getHopQua();
            product.setTonKho(product.getTonKho() + line.getSoLuong());
            products.save(product);
        }

        if (order.getMaGiamGia() != null && order.getMaGiamGia().getMaVoucher() != null) {
            vouchers.decrementUsageIfPositive(order.getMaGiamGia().getMaVoucher());
        }

        if (wasPaid) {
            List<MaQrLoiChuc> linkedQrs = qrCodes.findByDonHang_MaDonHang(order.getMaDonHang());
            for (MaQrLoiChuc qr : linkedQrs) {
                qr.setDaKichHoat(false);
            }
            qrCodes.saveAll(linkedQrs);
        }

        if (auditService != null) {
            long recentCancels = orders.countByNguoiDung_MaNguoiDungAndTrangThaiAndNgayCapNhatAfter(
                    userId, TrangThaiDon.CANCELLED, LocalDateTime.now().minusHours(24));
            if (recentCancels >= CANCEL_ABUSE_THRESHOLD) {
                String severity = recentCancels >= CANCEL_ABUSE_HIGH_THRESHOLD ? "HIGH" : "MEDIUM";
                auditService.recordEvent(
                        order.getNguoiDung(),
                        "ORDER_CANCEL_ABUSE",
                        severity,
                        "/api/v1/orders/" + order.getSoDonHang() + "/cancel",
                        clientIp,
                        "Hủy " + recentCancels + " đơn hàng trong 24 giờ gần nhất"
                );
            }
        }

        return new OrderCancelResponse(
                order.getSoDonHang(),
                order.getTrangThai().name().toLowerCase(Locale.ROOT)
        );
    }

    public DonHang loadOwnedOrder(Long userId, String orderCode) {
        DonHang order = orders.findBySoDonHangIgnoreCase(orderCode.trim())
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        if (!Objects.equals(order.getNguoiDung().getMaNguoiDung(), userId)) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
        return order;
    }

    private MaGiamGia resolveValidVoucher(String code, BigDecimal subtotal) {
        MaGiamGia voucher = vouchers.findByMaCodeIgnoreCase(code)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_VOUCHER));
        LocalDateTime now = LocalDateTime.now();
        boolean valid = Boolean.TRUE.equals(voucher.getTrangThai())
                && !now.isBefore(voucher.getNgayBatDau())
                && !now.isAfter(voucher.getNgayHetHan())
                && voucher.getSoLuotDaDung() < voucher.getSoLuotToiDa()
                && subtotal.compareTo(voucher.getDonToiThieu()) >= 0;
        if (!valid) {
            throw new AppException(ErrorCode.INVALID_VOUCHER);
        }
        return voucher;
    }

    private BigDecimal calculateVoucherDiscount(MaGiamGia voucher, BigDecimal subtotal) {
        if ("PERCENT".equalsIgnoreCase(voucher.getLoaiGiam())) {
            BigDecimal computed = subtotal.multiply(voucher.getGiaTriGiam())
                    .divide(HUNDRED, 2, RoundingMode.HALF_UP);
            if (voucher.getGiamToiDa() != null) {
                return computed.min(voucher.getGiamToiDa());
            }
            return computed;
        }
        return voucher.getGiaTriGiam().min(subtotal);
    }

    private TrangThaiDon parseStatus(String raw) {
        try {
            return TrangThaiDon.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS);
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
