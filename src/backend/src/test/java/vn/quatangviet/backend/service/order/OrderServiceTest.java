package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import vn.quatangviet.backend.service.premium.PremiumService;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.order.OrderCreateRequest;
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.order.BanNhapDatHangRepository;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;
import vn.quatangviet.backend.repository.order.PhanBoGiaoHangRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;
import vn.quatangviet.backend.service.design.GreetingQrService;
import vn.quatangviet.backend.service.design.QrCodeGenerator;
import vn.quatangviet.backend.service.marketing.VoucherService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock private PremiumService premium;

    @Mock private DonHangRepository orders;
    @Mock private ChiTietDonRepository orderItems;
    @Mock private DiemGiaoHangRepository shipments;
    @Mock private PhanBoGiaoHangRepository allocations;
    @Mock private MucGioHangRepository cartItems;
    @Mock private BanNhapDatHangRepository drafts;
    @Mock private HopQuaRepository products;
    @Mock private MaGiamGiaRepository vouchers;
    @Mock private ChienDichMuaRepository campaigns;
    @Mock private MaQrLoiChucRepository qrCodes;
    @Mock private NguoiDungRepository users;
    @Mock private ChietKhauSoLuongRepository discounts;
    @Mock private SecurityAuditService auditService;

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        orderService = new OrderService(
                orders, orderItems, shipments, allocations, cartItems, drafts, products,
                new VoucherService(vouchers, campaigns, users, auditService),
                new GreetingQrService(qrCodes, new QrCodeGenerator(), "http://localhost:3000"), users,
                new PricingCalculator(discounts, premium),
                new ShippingCalculator(10.850632, 106.771913)
        );
    }

    @ParameterizedTest
    @CsvSource({
            "3, Bạn còn 2 hộp chưa phân bổ",
            "7, Bạn đã phân bổ thừa 2 hộp"
    })
    void createOrder_shipmentQtyMismatch_reportsDifferenceBeforeReservingStock(int quantity, String message) {
        NguoiDung user = createUser(1L);
        HopQua gift = createProduct(1L, 50);
        MucGioHang item = new MucGioHang();
        item.setHopQua(gift);
        item.setSoLuong(5);

        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(user));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));

        OrderCreateRequest req = new OrderCreateRequest(
                List.of(new OrderShipmentRequest(
                        "Anh Nam", "0901234567", "123 Lê Lợi", null, null, "TP.HCM",
                        new BigDecimal("10.77"), new BigDecimal("106.70"), quantity, null)),
                null, false, null, null, null, BigDecimal.ZERO);

        AppException ex = assertThrows(AppException.class, () -> orderService.createOrder(1L, req));
        assertEquals(ErrorCode.SHIPMENT_QTY_MISMATCH, ex.getErrorCode());
        assertEquals(message, ex.getMessage());
        verifyNoInteractions(products, orders, vouchers);
    }

    @Test
    void checkoutRejectsMismatchedDesignBeforeReservingStock() {
        var user = createUser(1L);
        var design = new ThietKeCaNhan();
        design.setNguoiDung(user);
        design.setHopQua(createProduct(2L, 10));
        var item = new MucGioHang();
        item.setHopQua(createProduct(1L, 10));
        item.setThietKeCaNhan(design);
        item.setSoLuong(1);
        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(user));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));

        var shipment = new OrderShipmentRequest("Anh Nam", "0901234567", "123 Lê Lợi", null, null,
                "TP.HCM", new BigDecimal("10.77"), new BigDecimal("106.70"), 1, null);
        var request = new OrderCreateRequest(List.of(shipment), null, false, null, null, null, BigDecimal.ZERO);
        var error = assertThrows(AppException.class, () -> orderService.createOrder(1L, request));

        assertEquals(ErrorCode.DESIGN_PRODUCT_MISMATCH, error.getErrorCode());
        verifyNoInteractions(products, vouchers, orders, qrCodes, drafts);
    }

    @Test
    void createOrder_atomicStockUnavailable_throwsOutOfStock() {
        NguoiDung user = createUser(1L);
        HopQua gift = createProduct(1L, 5);
        MucGioHang item = new MucGioHang();
        item.setHopQua(gift);
        item.setSoLuong(5);

        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(user));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));
        when(products.decrementStockIfAvailable(1L, 5, false)).thenReturn(0);
        when(products.findLockedByMaHopQua(1L)).thenReturn(Optional.of(createProduct(1L, 2)));

        OrderCreateRequest req = new OrderCreateRequest(
                List.of(new OrderShipmentRequest(
                        "Anh Nam", "0901234567", "123 Lê Lợi", null, null, "TP.HCM",
                        new BigDecimal("10.77"), new BigDecimal("106.70"), 5, null)),
                null, false, null, null, null, BigDecimal.ZERO);

        AppException ex = assertThrows(AppException.class, () -> orderService.createOrder(1L, req));
        assertEquals(ErrorCode.OUT_OF_STOCK, ex.getErrorCode());
        assertEquals("Hộp Quà Tết chỉ còn 2 hộp", ex.getMessage());
    }

    @Test
    void createOrder_atomicVoucherLimitReached_throwsInvalidVoucher() {
        NguoiDung user = createUser(1L);
        HopQua gift = createProduct(1L, 20);
        MucGioHang item = new MucGioHang();
        item.setHopQua(gift);
        item.setSoLuong(2);

        MaGiamGia voucher = new MaGiamGia();
        voucher.setMaVoucher(7L);
        voucher.setMaCode("TET2027");
        voucher.setLoaiGiam("FIXED");
        voucher.setGiaTriGiam(new BigDecimal("100000"));
        voucher.setDonToiThieu(BigDecimal.ZERO);
        voucher.setSoLuotToiDa(10);
        voucher.setSoLuotDaDung(9);
        voucher.setNgayBatDau(LocalDateTime.now().minusDays(1));
        voucher.setNgayHetHan(LocalDateTime.now().plusDays(1));
        voucher.setTrangThai(true);

        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(user));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));
        when(products.decrementStockIfAvailable(1L, 2, false)).thenReturn(1);
        when(vouchers.findLockedByMaCodeIgnoreCase("TET2027")).thenReturn(Optional.of(voucher));
        when(vouchers.incrementUsageIfAvailable(7L)).thenReturn(0);

        OrderCreateRequest req = new OrderCreateRequest(
                List.of(new OrderShipmentRequest(
                        "Anh Nam", "0901234567", "123 Lê Lợi", null, null, "TP.HCM",
                        new BigDecimal("10.77"), new BigDecimal("106.70"), 2, null)),
                "TET2027", false, null, null, null, BigDecimal.valueOf(959800));

        AppException ex = assertThrows(AppException.class, () -> orderService.createOrder(1L, req));
        assertEquals(ErrorCode.INVALID_VOUCHER, ex.getErrorCode());
        assertEquals("Mã giảm giá đã hết lượt sử dụng", ex.getFields().get("maVoucher"));
        verifyNoInteractions(orders);
    }

    @Test
    void missingInvoiceDetails_reportsBothFieldsBeforeReservingStock() {
        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(createUser(1L)));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(new MucGioHang()));
        var request = new OrderCreateRequest(List.of(), null, true, " ", null, null, BigDecimal.ZERO);

        var error = assertThrows(AppException.class, () -> orderService.createOrder(1L, request));

        assertEquals(ErrorCode.VAT_INFO_REQUIRED, error.getErrorCode());
        assertEquals("Vui lòng nhập tên công ty", error.getFields().get("tenCongTyVat"));
        assertEquals("Vui lòng nhập mã số thuế", error.getFields().get("maSoThueVat"));
        verifyNoInteractions(orders, products, vouchers);
    }

    @Test
    void createOrder_invalidVatTaxCode_throwsValidationError() {
        NguoiDung user = createUser(1L);
        HopQua gift = createProduct(1L, 50);
        MucGioHang item = new MucGioHang();
        item.setHopQua(gift);
        item.setSoLuong(2);

        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(user));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));

        OrderCreateRequest req = new OrderCreateRequest(
                List.of(new OrderShipmentRequest(
                        "Anh Nam", "0901234567", "123 Lê Lợi", null, null, "TP.HCM",
                        new BigDecimal("10.77"), new BigDecimal("106.70"), 2, null)),
                null, true, "Công ty TNHH ABC", "12345", null, BigDecimal.ZERO);

        AppException ex = assertThrows(AppException.class, () -> orderService.createOrder(1L, req));
        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
        assertEquals("Mã số thuế chưa đúng định dạng", ex.getFields().get("maSoThueVat"));
    }

    @Test
    void createOrder_retriesWhenGeneratedOrderCodeAlreadyExists() {
        NguoiDung user = createUser(1L);
        HopQua gift = createProduct(1L, 50);
        MucGioHang item = new MucGioHang();
        item.setMaMucGioHang(10L);
        item.setHopQua(gift);
        item.setSoLuong(2);

        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(user));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));
        when(products.decrementStockIfAvailable(1L, 2, false)).thenReturn(1);
        when(orders.existsBySoDonHangIgnoreCase(anyString())).thenReturn(true, false);
        when(orders.save(any(DonHang.class))).thenAnswer(inv -> {
            DonHang saved = inv.getArgument(0);
            saved.setMaDonHang(99L);
            return saved;
        });
        when(orderItems.save(any())).thenAnswer(inv -> inv.getArgument(0));

        OrderCreateRequest req = new OrderCreateRequest(
                List.of(new OrderShipmentRequest(
                        "Anh Nam", "0901234567", "123 Lê Lợi", null, null, "TP.HCM",
                        new BigDecimal("10.77"), new BigDecimal("106.70"), 2, null)),
                null, false, null, null, null, BigDecimal.valueOf(1059800));

        var response = orderService.createOrder(1L, req);

        assertTrue(response.soDonHang().matches("QTV-\\d{8}-[A-Z0-9]{8}"));
        verify(orders, times(2)).existsBySoDonHangIgnoreCase(anyString());
    }

    @Test
    void createOrder_whenOrderCodeRetriesExhausted_throwsConflict() {
        NguoiDung user = createUser(1L);
        HopQua gift = createProduct(1L, 50);
        MucGioHang item = new MucGioHang();
        item.setMaMucGioHang(10L);
        item.setHopQua(gift);
        item.setSoLuong(1);

        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(user));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));
        when(products.decrementStockIfAvailable(1L, 1, false)).thenReturn(1);
        when(orders.existsBySoDonHangIgnoreCase(anyString())).thenReturn(true);

        OrderCreateRequest req = new OrderCreateRequest(
                List.of(new OrderShipmentRequest(
                        "Anh Nam", "0901234567", "123 Lê Lợi", null, null, "TP.HCM",
                        new BigDecimal("10.77"), new BigDecimal("106.70"), 1, null)),
                null, false, null, null, null, BigDecimal.valueOf(554800));

        AppException ex = assertThrows(AppException.class, () -> orderService.createOrder(1L, req));
        assertEquals(ErrorCode.DATA_CONFLICT, ex.getErrorCode());
    }

    private NguoiDung createUser(Long id) {
        NguoiDung u = new NguoiDung();
        u.setMaNguoiDung(id);
        return u;
    }

    private HopQua createProduct(Long id, int stock) {
        HopQua hq = new HopQua();
        hq.setMaHopQua(id);
        hq.setTenHopQua("Hộp Quà Tết");
        hq.setDanhMuc(new vn.quatangviet.backend.model.entity.DanhMuc());
        hq.setGiaCoBan(new BigDecimal("500000"));
        hq.setTonKho(stock);
        return hq;
    }
}
