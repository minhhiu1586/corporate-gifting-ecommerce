package vn.quatangviet.backend.service.order;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.order.CartItemDto;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.model.dto.order.OrderCreateRequest;
import vn.quatangviet.backend.model.dto.order.OrderCreateResponse;
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.entity.ChiTietDon;
import vn.quatangviet.backend.model.entity.DiemGiaoHang;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.PhanBoGiaoHang;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.order.BanNhapDatHangRepository;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;
import vn.quatangviet.backend.repository.order.PhanBoGiaoHangRepository;
import vn.quatangviet.backend.service.common.TaxCodeValidator;
import vn.quatangviet.backend.service.design.GreetingQrService;
import vn.quatangviet.backend.service.marketing.VoucherService;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

@Service
public class OrderService {

    private static final DateTimeFormatter DATE_CODE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final String ORDER_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int ORDER_CODE_SUFFIX_LENGTH = 8;
    private static final int MAX_ORDER_CODE_ATTEMPTS = 10;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final DonHangRepository orders;
    private final ChiTietDonRepository orderItems;
    private final DiemGiaoHangRepository shipments;
    private final PhanBoGiaoHangRepository allocations;
    private final MucGioHangRepository cartItems;
    private final BanNhapDatHangRepository drafts;
    private final HopQuaRepository products;
    private final VoucherService vouchers;
    private final GreetingQrService greetingQr;
    private final NguoiDungRepository users;
    private final PricingCalculator pricing;
    private final ShippingCalculator shipping;

    public OrderService(
            DonHangRepository orders,
            ChiTietDonRepository orderItems,
            DiemGiaoHangRepository shipments,
            PhanBoGiaoHangRepository allocations,
            MucGioHangRepository cartItems,
            BanNhapDatHangRepository drafts,
            HopQuaRepository products,
            VoucherService vouchers,
            GreetingQrService greetingQr,
            NguoiDungRepository users,
            PricingCalculator pricing,
            ShippingCalculator shipping) {
        this.orders = orders;
        this.orderItems = orderItems;
        this.shipments = shipments;
        this.allocations = allocations;
        this.cartItems = cartItems;
        this.drafts = drafts;
        this.products = products;
        this.vouchers = vouchers;
        this.greetingQr = greetingQr;
        this.users = users;
        this.pricing = pricing;
        this.shipping = shipping;
    }

    @Transactional
    public OrderCreateResponse createOrder(Long userId, OrderCreateRequest request) {
        NguoiDung user = users.findLockedByMaNguoiDung(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        List<MucGioHang> userCart = cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(userId);
        if (userCart.isEmpty()) {
            throw new AppException(ErrorCode.CART_EMPTY);
        }

        OrderLimits.quantity(userCart, 0);
        validateInvoice(request);
        var plan = ShipmentAllocation.forOrder(userCart, request.shipments());
        reserveStock(userId, userCart);

        CartResponse priced = pricing.calculateCart(userId, userCart);

        MaGiamGia appliedVoucher = null;
        BigDecimal voucherDiscount = BigDecimal.ZERO;
        if (!isBlank(request.maVoucher())) {
            BigDecimal merchandise = priced.merchandiseTotal();
            appliedVoucher = vouchers.claimForOrder(request.maVoucher(), merchandise);
            voucherDiscount = VoucherService.calculateDiscountAmount(appliedVoucher, merchandise);
        }

        BigDecimal totalShipping = BigDecimal.ZERO;
        List<DiemGiaoHang> shipmentEntities = new ArrayList<>();
        for (OrderShipmentRequest shipReq : request.shipments()) {
            BigDecimal distance = shipping.haversineKm(
                    shipReq.viDo().doubleValue(), shipReq.kinhDo().doubleValue());
            BigDecimal fee = shipping.calculateFee(distance, shipReq.soHopGiao());
            totalShipping = totalShipping.add(fee);

            DiemGiaoHang entity = new DiemGiaoHang();
            entity.setEmailNhanThiep(trimToNull(shipReq.emailNhanThiep()));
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

        BigDecimal grandTotal = priced.tongTamTinhThanhToan()
                .subtract(voucherDiscount)
                .add(totalShipping);
        OrderLimits.check(priced.tamTinh(), priced.giamTheoSoLuong(), priced.tongPhuPhiPremium(),
                voucherDiscount, totalShipping, grandTotal);
        for (var line : priced.items()) OrderLimits.check(line.thanhTien(), line.phuPhiPremium());
        if (request.tongThanhToanDaXem() == null) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "tongThanhToanDaXem",
                    "Vui lòng xác nhận tổng tiền đơn hàng");
        }
        if (grandTotal.compareTo(request.tongThanhToanDaXem()) != 0) {
            throw new AppException(ErrorCode.ORDER_TOTAL_CHANGED);
        }

        DonHang order = new DonHang();
        order.setNguoiDung(user);
        order.setMaGiamGia(appliedVoucher);
        order.setSoDonHang(allocateUniqueOrderCode());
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

        order.setEmailHoaDon(trimToNull(request.emailHoaDon()));
        DonHang savedOrder = orders.save(order);

        var linkedDesignIds = new HashSet<Long>();
        var linesByCartId = new HashMap<Long, ChiTietDon>();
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
            detail.setPhuPhiPremium(dto.phuPhiPremium());
            detail.setThanhTien(dto.thanhTien());
            linesByCartId.put(cartItem.getMaMucGioHang(), orderItems.save(detail));

            if (cartItem.getThietKeCaNhan() != null) {
                linkedDesignIds.add(cartItem.getThietKeCaNhan().getMaThietKe());
            }
        }

        for (DiemGiaoHang shipEntity : shipmentEntities) {
            shipEntity.setDonHang(savedOrder);
        }
        shipments.saveAll(shipmentEntities);
        saveAllocations(plan, shipmentEntities, linesByCartId);

        greetingQr.assignToOrder(savedOrder, linkedDesignIds);

        cartItems.deleteAll(userCart);
        drafts.deleteForUser(userId);

        return new OrderCreateResponse(
                savedOrder.getMaDonHang(),
                savedOrder.getSoDonHang(),
                savedOrder.getTrangThai().name().toLowerCase(Locale.ROOT),
                savedOrder.getTongThanhToan()
        );
    }

    private void reserveStock(Long userId, List<MucGioHang> cart) {
        Map<Long, Integer> quantities = new TreeMap<>();
        var customized = new HashSet<Long>();
        for (var item : cart) {
            var product = item.getHopQua();
            var design = item.getThietKeCaNhan();
            StockValidator.checkAvailable(product);
            DesignValidator.check(userId, product, design);
            quantities.merge(product.getMaHopQua(), item.getSoLuong(), Integer::sum);
            if (design != null) {
                customized.add(product.getMaHopQua());
            }
        }
        quantities.forEach((id, quantity) -> reserveProduct(id, quantity, customized.contains(id)));
    }

    private void reserveProduct(Long id, int quantity, boolean customized) {
        if (products.decrementStockIfAvailable(id, quantity, customized) > 0) {
            return;
        }
        var product = products.findLockedByMaHopQua(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
        StockValidator.checkAvailable(product);
        if (customized && !Boolean.TRUE.equals(product.getChoPhepCaNhanHoa())) {
            throw new AppException(ErrorCode.PRODUCT_NOT_CUSTOMIZABLE);
        }
        throw new AppException(ErrorCode.OUT_OF_STOCK,
                product.getTenHopQua() + " chỉ còn " + product.getTonKho() + " hộp");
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

    private void saveAllocations(List<ShipmentAllocation> plan, List<DiemGiaoHang> points,
                                 Map<Long, ChiTietDon> linesByCartId) {
        var rows = new ArrayList<PhanBoGiaoHang>();
        for (int i = 0; i < points.size(); i++) {
            for (var line : plan.get(i).lines()) {
                var detail = linesByCartId.get(line.maMucGioHang());
                rows.add(new PhanBoGiaoHang(points.get(i), detail, line.soLuong()));
            }
        }
        allocations.saveAll(rows);
    }

    private String allocateUniqueOrderCode() {
        for (int attempt = 0; attempt < MAX_ORDER_CODE_ATTEMPTS; attempt++) {
            String candidate = generateOrderCode();
            if (!orders.existsBySoDonHangIgnoreCase(candidate)) {
                return candidate;
            }
        }
        throw new AppException(ErrorCode.DATA_CONFLICT);
    }

    private String generateOrderCode() {
        StringBuilder suffix = new StringBuilder(ORDER_CODE_SUFFIX_LENGTH);
        for (int i = 0; i < ORDER_CODE_SUFFIX_LENGTH; i++) {
            suffix.append(ORDER_CODE_CHARS.charAt(RANDOM.nextInt(ORDER_CODE_CHARS.length())));
        }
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
