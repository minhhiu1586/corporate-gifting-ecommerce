package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.order.OrderCancelRequest;
import vn.quatangviet.backend.model.dto.order.OrderCancelResponse;
import vn.quatangviet.backend.model.dto.order.OrderCreateRequest;
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.entity.ChiTietDon;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock private DonHangRepository orders;
    @Mock private ChiTietDonRepository orderItems;
    @Mock private DiemGiaoHangRepository shipments;
    @Mock private ThanhToanRepository payments;
    @Mock private MucGioHangRepository cartItems;
    @Mock private HopQuaRepository products;
    @Mock private MaGiamGiaRepository vouchers;
    @Mock private MaQrLoiChucRepository qrCodes;
    @Mock private NguoiDungRepository users;
    @Mock private ChietKhauSoLuongRepository discounts;

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        orderService = new OrderService(
                orders, orderItems, shipments, payments, cartItems, products,
                vouchers, qrCodes, users,
                new PricingCalculator(discounts),
                new ShippingCalculator(10.850632, 106.771913)
        );
    }

    @Test
    void createOrder_shipmentQtyMismatch_throwsBadRequest() {
        NguoiDung user = createUser(1L);
        HopQua gift = createProduct(1L, 50);
        MucGioHang item = new MucGioHang();
        item.setHopQua(gift);
        item.setSoLuong(5);

        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));

        OrderCreateRequest req = new OrderCreateRequest(
                List.of(new OrderShipmentRequest(
                        "Anh Nam", "0901234567", "123 Lê Lợi", null, null, "TP.HCM",
                        new BigDecimal("10.77"), new BigDecimal("106.70"), 3)),
                null, false, null, null, null);

        AppException ex = assertThrows(AppException.class, () -> orderService.createOrder(1L, req));
        assertEquals(ErrorCode.SHIPMENT_QTY_MISMATCH, ex.getErrorCode());
    }

    @Test
    void createOrder_atomicStockUnavailable_throwsOutOfStock() {
        NguoiDung user = createUser(1L);
        HopQua gift = createProduct(1L, 5);
        MucGioHang item = new MucGioHang();
        item.setHopQua(gift);
        item.setSoLuong(5);

        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));
        when(products.decrementStockIfAvailable(1L, 5)).thenReturn(0);
        when(products.existsById(1L)).thenReturn(true);

        OrderCreateRequest req = new OrderCreateRequest(
                List.of(new OrderShipmentRequest(
                        "Anh Nam", "0901234567", "123 Lê Lợi", null, null, "TP.HCM",
                        new BigDecimal("10.77"), new BigDecimal("106.70"), 5)),
                null, false, null, null, null);

        AppException ex = assertThrows(AppException.class, () -> orderService.createOrder(1L, req));
        assertEquals(ErrorCode.OUT_OF_STOCK, ex.getErrorCode());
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

        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(item));
        when(products.decrementStockIfAvailable(1L, 2)).thenReturn(1);
        when(vouchers.findByMaCodeIgnoreCase("TET2027")).thenReturn(Optional.of(voucher));
        when(vouchers.incrementUsageIfAvailable(7L)).thenReturn(0);

        OrderCreateRequest req = new OrderCreateRequest(
                List.of(new OrderShipmentRequest(
                        "Anh Nam", "0901234567", "123 Lê Lợi", null, null, "TP.HCM",
                        new BigDecimal("10.77"), new BigDecimal("106.70"), 2)),
                "TET2027", false, null, null, null);

        AppException ex = assertThrows(AppException.class, () -> orderService.createOrder(1L, req));
        assertEquals(ErrorCode.INVALID_VOUCHER, ex.getErrorCode());
    }

    @Test
    void cancelOrder_whenPreparing_throwsCancelLocked() {
        DonHang order = createOrder(1L, "QTV-20261228-1001", TrangThaiDon.PREPARING);
        when(orders.findBySoDonHangIgnoreCase("QTV-20261228-1001")).thenReturn(Optional.of(order));

        AppException ex = assertThrows(AppException.class,
                () -> orderService.cancelOrder(1L, "QTV-20261228-1001", new OrderCancelRequest("Đổi ý")));
        assertEquals(ErrorCode.ORDER_CANCEL_LOCKED, ex.getErrorCode());
    }

    @Test
    void cancelOrder_whenPending_cancelsAndRestoresStock() {
        DonHang order = createOrder(1L, "QTV-20261228-1002", TrangThaiDon.PENDING);
        HopQua gift = createProduct(1L, 10);
        ChiTietDon line = new ChiTietDon();
        line.setHopQua(gift);
        line.setSoLuong(4);

        when(orders.findBySoDonHangIgnoreCase("QTV-20261228-1002")).thenReturn(Optional.of(order));
        when(orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(100L)).thenReturn(List.of(line));

        OrderCancelResponse res = orderService.cancelOrder(
                1L, "QTV-20261228-1002", new OrderCancelRequest("Đặt nhầm số lượng"));

        assertEquals("cancelled", res.trangThai());
        assertEquals(14, gift.getTonKho());
        verify(products).save(gift);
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
        hq.setGiaCoBan(new BigDecimal("500000"));
        hq.setTonKho(stock);
        return hq;
    }

    private DonHang createOrder(Long userId, String code, TrangThaiDon status) {
        DonHang o = new DonHang();
        o.setMaDonHang(100L);
        o.setNguoiDung(createUser(userId));
        o.setSoDonHang(code);
        o.setTrangThai(status);
        return o;
    }
}
