package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionTemplate;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.checkout.CheckoutDraftData;
import vn.quatangviet.backend.model.dto.checkout.DraftShipment;
import vn.quatangviet.backend.model.dto.checkout.SaveDraftRequest;
import vn.quatangviet.backend.model.dto.order.CartItemAddRequest;
import vn.quatangviet.backend.model.dto.order.OrderCancelRequest;
import vn.quatangviet.backend.model.dto.order.OrderCreateRequest;
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.entity.ChietKhauSoLuong;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.payment.PaymentGateway;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
@ActiveProfiles("test")
@MockitoBean(types = {PaymentGateway.class, BrevoEmailService.class, MediaUploadService.class})
class CheckoutConcurrencyTest {

    @Autowired private CartService cart;
    @Autowired private OrderService checkout;
    @Autowired private OrderCancellationService cancellations;
    @Autowired private OrderQueryService queries;
    @Autowired private CheckoutDraftService drafts;
    @Autowired private OrderExpiryScheduler expiry;
    @Autowired private NguoiDungRepository users;
    @Autowired private DanhMucRepository categories;
    @Autowired private HopQuaRepository products;
    @Autowired private ChietKhauSoLuongRepository discounts;
    @Autowired private MaGiamGiaRepository vouchers;
    @Autowired private DonHangRepository orders;
    @Autowired private TransactionTemplate transactions;

    private final String code = UUID.randomUUID().toString().substring(0, 12);
    private Long productId;

    @Test
    void voucherThresholdAndDiscountUseMerchandiseAfterQuantityDiscount() {
        createProduct(20);
        var tier = new ChietKhauSoLuong();
        tier.setHopQua(products.findById(productId).orElseThrow());
        tier.setSoLuongToiThieu(10);
        tier.setPhanTramGiam(new BigDecimal("5"));
        discounts.save(tier);
        createVoucher(1);
        var voucher = vouchers.findByMaCodeIgnoreCase(code).orElseThrow();
        voucher.setLoaiGiam("PERCENT");
        voucher.setGiaTriGiam(new BigDecimal("100"));
        voucher.setDonToiThieu(new BigDecimal("1900001"));
        vouchers.save(voucher);
        Long user = customerWithCart(10);
        var data = new CheckoutDraftData(List.of(), code, false, null, null);
        drafts.save(user, new SaveDraftRequest(null, data));

        assertThat(drafts.get(user).kiemTra().voucher().hopLe()).isFalse();
        var error = assertThrows(AppException.class, () -> checkout.createOrder(user, request(10, code, new BigDecimal("99800"))));
        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.INVALID_VOUCHER);
        assertThat(stock()).isEqualTo(20);
        assertThat(usedVouchers()).isZero();
        assertThat(cart.getCart(user).tongSoLuong()).isEqualTo(10);

        voucher.setDonToiThieu(new BigDecimal("1900000"));
        vouchers.save(voucher);
        var preview = drafts.get(user).kiemTra().voucher();
        assertThat(preview.soTienGiam()).isEqualByComparingTo("1900000");
        var result = checkout.createOrder(user, request(10, code, new BigDecimal("99800")));
        var detail = queries.getOrderDetail(user, result.soDonHang());
        assertThat(detail.giamVoucher()).isEqualByComparingTo(preview.soTienGiam());
        assertThat(detail.tongThanhToan()).isPositive().isEqualByComparingTo(detail.tongPhiShip());
        assertThat(usedVouchers()).isOne();
    }

    @Test
    void draftOnlyDisappearsAfterCheckoutCommits() {
        createProduct(10);
        createVoucher(1);
        Long user = customerWithCart(2);
        var point = new DraftShipment("An", "090", null, "79", "26740", "TP.HCM",
                null, null, new BigDecimal("10.77"), new BigDecimal("106.70"), BigDecimal.valueOf(2), null);
        var data = new CheckoutDraftData(List.of(point), code, false, null, null);
        var saved = drafts.save(user, new SaveDraftRequest(null, data));
        var review = drafts.get(user).kiemTra();
        assertThat(review.voucher().soTienGiam()).isEqualByComparingTo("10000");
        assertThat(review.phiGiaoHang().tongPhiShip()).isPositive();
        assertThat(review.canPhanBoLai()).isFalse();
        assertThat(usedVouchers()).isZero();
        assertThat(stock()).isEqualTo(10);

        for (String stale : List.of("449799", "449801")) {
            var error = assertThrows(AppException.class,
                    () -> checkout.createOrder(user, request(2, code, new BigDecimal(stale))));
            assertThat(error.getErrorCode()).isEqualTo(ErrorCode.ORDER_TOTAL_CHANGED);
            assertThat(drafts.get(user).phienBan()).isEqualTo(saved.phienBan());
            assertThat(cart.getCart(user).tongSoLuong()).isEqualTo(2);
            assertThat(usedVouchers()).isZero();
            assertThat(stock()).isEqualTo(10);
        }

        transactions.executeWithoutResult(status -> {
            checkout.createOrder(user, request(2, code));
            status.setRollbackOnly();
        });
        assertThat(drafts.get(user).phienBan()).isEqualTo(saved.phienBan());
        assertThat(usedVouchers()).isZero();
        assertThat(stock()).isEqualTo(10);

        checkout.createOrder(user, request(2, code));
        assertThat(drafts.get(user).coBanNhap()).isFalse();
        assertThat(usedVouchers()).isOne();
        assertThat(stock()).isEqualTo(8);
    }

    @Test
    void sameAddress_keepsBothRecipientsAndChargesEachDelivery() {
        createProduct(10);
        Long user = customerWithCart(5);
        var first = new OrderShipmentRequest(" Nguyễn An ", "090 123 4567", " 12 Lê Lợi ", null, null,
                "TP.HCM", new BigDecimal("10.77"), new BigDecimal("106.70"), 2, null);
        var second = new OrderShipmentRequest("Trần Bình", "+84 903 456 789", "12 Lê Lợi", null, null,
                "TP.HCM", first.viDo(), first.kinhDo(), 3, null);
        var request = new OrderCreateRequest(List.of(first, second), null, true, "Công ty An", "0312345678001", null,
                new BigDecimal("1124600"));

        var result = checkout.createOrder(user, request);
        var detail = queries.getOrderDetail(user, result.soDonHang());
        var deliveries = detail.shipments();

        assertThat(deliveries).hasSize(2);
        assertThat(deliveries.getFirst().phanBo().getFirst().maDongDon()).isEqualTo(detail.items().getFirst().maDongDon());
        assertThat(deliveries.getFirst().phanBo().getFirst().soLuong()).isEqualTo(2);
        assertThat(deliveries.getLast().phanBo().getFirst().soLuong()).isEqualTo(3);
        assertThat(detail.maSoThueVat()).isEqualTo("0312345678-001");
        assertThat(deliveries.getFirst().tenNguoiNhan()).isEqualTo("Nguyễn An");
        assertThat(deliveries.getFirst().sdtNguoiNhan()).isEqualTo("0901234567");
        assertThat(deliveries.getLast().sdtNguoiNhan()).isEqualTo("+84903456789");
        assertThat(deliveries).allMatch(point -> point.diaChiChiTiet().equals("12 Lê Lợi"));
        assertThat(detail.tongPhiShip()).isEqualByComparingTo(
                deliveries.getFirst().phiVanChuyen().add(deliveries.getLast().phiVanChuyen()));
        assertThat(stock()).isEqualTo(5);
    }

    @Test
    void discontinuedProduct_keepsCartAndStock() {
        createProduct(10);
        Long user = customerWithCart(3);
        var product = products.findById(productId).orElseThrow();
        product.setTrangThai("INACTIVE");
        products.save(product);

        var error = assertThrows(AppException.class, () -> checkout.createOrder(user, request(3, null)));

        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.PRODUCT_UNAVAILABLE);
        assertThat(stock()).isEqualTo(10);
        assertThat(cart.getCart(user).tongSoLuong()).isEqualTo(3);
    }

    @Test
    void unpaidOrderExpiresOnce_withoutChangingCurrentCart() {
        createProduct(10);
        createVoucher(1);
        Long user = customerWithCart(2);
        var result = checkout.createOrder(user, request(2, code));
        cart.addItem(user, new CartItemAddRequest(productId, null, 3));

        expiry.expireOrders();
        assertThat(stock()).isEqualTo(8);
        assertThat(usedVouchers()).isOne();

        var order = orders.findById(result.maDonHang()).orElseThrow();
        order.setNgayTao(LocalDateTime.now().minusMinutes(16));
        orders.save(order);
        expiry.expireOrders();
        expiry.expireOrders();

        var cancelled = orders.findById(result.maDonHang()).orElseThrow();
        assertThat(cancelled.getTrangThai()).isEqualTo(TrangThaiDon.CANCELLED);
        assertThat(cancelled.isHuyTuDong()).isTrue();
        assertThat(cancelled.getThoiDiemHuy()).isNotNull();
        assertThat(orders.countCustomerCancellations(user, LocalDateTime.now().minusDays(1))).isZero();
        assertThat(stock()).isEqualTo(10);
        assertThat(usedVouchers()).isZero();
        assertThat(cart.getCart(user).tongSoLuong()).isEqualTo(3);
    }

    @Test
    void expiryRacingCustomerCancellationRestoresOnlyOneReservation() throws Exception {
        createProduct(10);
        createVoucher(2);
        Long user = customerWithCart(2);
        var result = checkout.createOrder(user, request(2, code));
        checkout.createOrder(customerWithCart(3), request(3, code));
        var order = orders.findById(result.maDonHang()).orElseThrow();
        order.setNgayTao(LocalDateTime.now().minusMinutes(16));
        orders.save(order);
        assertThat(stock()).isEqualTo(5);
        assertThat(usedVouchers()).isEqualTo(2);

        var start = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var automatic = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                cancellations.expireUnpaidOrder(result.maDonHang(), List.of());
                return null;
            });
            var customer = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                try {
                    cancellations.cancelOrder(user, result.soDonHang(), new OrderCancelRequest("Đặt nhầm số lượng"));
                    return true;
                } catch (AppException ex) {
                    assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.ORDER_CANCEL_LOCKED);
                    return false;
                }
            });
            automatic.get(10, TimeUnit.SECONDS);
            boolean customerCancelled = customer.get(10, TimeUnit.SECONDS);
            var cancelled = orders.findById(result.maDonHang()).orElseThrow();
            assertThat(cancelled.getTrangThai()).isEqualTo(TrangThaiDon.CANCELLED);
            assertThat(cancelled.isHuyTuDong()).isEqualTo(!customerCancelled);
        }
        assertThat(stock()).isEqualTo(7);
        assertThat(usedVouchers()).isOne();
    }

    @Test
    void cancellationRollsBackStockAndVoucherTogetherWithOrder() {
        createProduct(10);
        createVoucher(1);
        Long user = customerWithCart(2);
        var result = checkout.createOrder(user, request(2, code));

        transactions.executeWithoutResult(transaction -> {
            cancellations.cancelOrder(user, result.soDonHang(), new OrderCancelRequest("Đặt nhầm số lượng"));
            transaction.setRollbackOnly();
        });

        assertThat(orders.findById(result.maDonHang()).orElseThrow().getTrangThai()).isEqualTo(TrangThaiDon.PENDING);
        assertThat(stock()).isEqualTo(8);
        assertThat(usedVouchers()).isOne();
    }

    @Test
    void doubleClick_createsOneOrderAndUsesVoucherOnce() throws Exception {
        createProduct(100);
        createVoucher(2);
        Long user = customerWithCart(30);

        placeTogether(user, user, 30, code, ErrorCode.CART_EMPTY);

        assertThat(stock()).isEqualTo(70);
        assertThat(usedVouchers()).isOne();
        assertThat(cart.getCart(user).items()).isEmpty();
    }

    @Test
    void lastBox_onlyOneCustomerBuysIt() throws Exception {
        createProduct(1);
        Long first = customerWithCart(1);
        Long second = customerWithCart(1);

        placeTogether(first, second, 1, null, ErrorCode.OUT_OF_STOCK);

        assertThat(stock()).isZero();
        assertOneCartRemains(first, second);
    }

    @Test
    void lastVoucher_rollsBackStockForUnsuccessfulCustomer() throws Exception {
        createProduct(10);
        createVoucher(1);
        Long first = customerWithCart(1);
        Long second = customerWithCart(1);

        placeTogether(first, second, 1, code, ErrorCode.INVALID_VOUCHER);

        assertThat(stock()).isEqualTo(9);
        assertThat(usedVouchers()).isOne();
        assertOneCartRemains(first, second);
    }

    @Test
    void addingSameProductDuringCheckout_keepsNewQuantity() throws Exception {
        createProduct(10);
        Long user = customerWithCart(2);

        try (var pool = Executors.newSingleThreadExecutor()) {
            var addition = transactions.execute(status -> {
                users.findLockedByMaNguoiDung(user).orElseThrow();
                var pending = pool.submit(() -> cart.addItem(user, new CartItemAddRequest(productId, null, 3)));
                checkout.createOrder(user, request(2, null));
                return pending;
            });
            addition.get(10, TimeUnit.SECONDS);
        }

        assertThat(stock()).isEqualTo(8);
        assertThat(cart.getCart(user).tongSoLuong()).isEqualTo(3);
    }

    private void placeTogether(Long first, Long second, int quantity, String voucher, ErrorCode expected) throws Exception {
        long before = orders.count();
        var start = new CyclicBarrier(2);
        var request = request(quantity, voucher);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> placeOrder(first, request, start));
            var b = pool.submit(() -> placeOrder(second, request, start));
            assertThat(List.of(a.get(10, TimeUnit.SECONDS), b.get(10, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder("created", expected.name());
        }
        assertThat(orders.count()).isEqualTo(before + 1);
    }

    private String placeOrder(Long user, OrderCreateRequest request, CyclicBarrier start) throws Exception {
        start.await(5, TimeUnit.SECONDS);
        try {
            checkout.createOrder(user, request);
            return "created";
        } catch (AppException ex) {
            return ex.getErrorCode().name();
        }
    }

    private void assertOneCartRemains(Long first, Long second) {
        assertThat(List.of(cart.getCart(first).tongSoLuong(), cart.getCart(second).tongSoLuong()))
                .containsExactlyInAnyOrder(0, 1);
    }

    private int stock() {
        return products.findById(productId).orElseThrow().getTonKho();
    }

    private int usedVouchers() {
        return vouchers.findByMaCodeIgnoreCase(code).orElseThrow().getSoLuotDaDung();
    }

    private OrderCreateRequest request(int quantity, String voucher) {
        long shipping = 54_800L + 5_000L * (quantity - 1);
        long discount = voucher == null ? 0 : 10_000L;
        return request(quantity, voucher, BigDecimal.valueOf(200_000L * quantity - discount + shipping));
    }

    private OrderCreateRequest request(int quantity, String voucher, BigDecimal total) {
        var shipment = new OrderShipmentRequest("Anh Nam", "0901234567", "123 Lê Lợi", null, null,
                "TP.HCM", new BigDecimal("10.77"), new BigDecimal("106.70"), quantity, null);
        return new OrderCreateRequest(List.of(shipment), voucher, false, null, null, null, total);
    }

    private Long customerWithCart(int quantity) {
        var user = new NguoiDung();
        user.setHoTen("Khách hàng");
        user.setEmail(UUID.randomUUID() + "@example.com");
        user.setMatKhauBam("test");
        Long id = users.save(user).getMaNguoiDung();
        cart.addItem(id, new CartItemAddRequest(productId, null, quantity));
        return id;
    }

    private void createProduct(int stock) {
        var category = new DanhMuc();
        category.setTenDanhMuc("Quà Tết");
        category.setDuongDanSlug(code);
        var product = new HopQua();
        product.setDanhMuc(categories.save(category));
        product.setMaSku(code);
        product.setDuongDanSlug(code);
        product.setTenHopQua("Hộp quà Tết");
        product.setGiaCoBan(new BigDecimal("200000"));
        product.setTonKho(stock);
        productId = products.save(product).getMaHopQua();
    }

    private void createVoucher(int limit) {
        var voucher = new MaGiamGia();
        voucher.setMaCode(code);
        voucher.setLoaiGiam("FIXED");
        voucher.setGiaTriGiam(new BigDecimal("10000"));
        voucher.setSoLuotToiDa(limit);
        voucher.setNgayBatDau(LocalDateTime.now().minusDays(1));
        voucher.setNgayHetHan(LocalDateTime.now().plusDays(1));
        vouchers.save(voucher);
    }
}
