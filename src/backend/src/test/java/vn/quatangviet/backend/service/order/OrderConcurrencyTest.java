package vn.quatangviet.backend.service.order;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.quatangviet.backend.model.dto.order.OrderCreateRequest;
import vn.quatangviet.backend.model.dto.order.OrderCancelRequest;
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.dto.payment.PayOsCreateResponse;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookRequest;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.MauThiep;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.MauThiepRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.design.ThietKeCaNhanRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;
import vn.quatangviet.backend.service.auth.JwtService;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.payment.PaymentGateway;
import vn.quatangviet.backend.service.payment.InvoicePdfService;
import vn.quatangviet.backend.service.payment.PaymentService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "server.address=127.0.0.1")
@ActiveProfiles("test")
@MockitoBean(types = {MediaUploadService.class, BrevoEmailService.class, PaymentGateway.class})
class OrderConcurrencyTest {
    @Autowired private TestRestTemplate http;
    @Autowired private JwtService jwt;
    @Autowired private JdbcTemplate db;
    @Autowired private NguoiDungRepository users;
    @Autowired private DanhMucRepository categories;
    @Autowired private HopQuaRepository products;
    @Autowired private MauThiepRepository templates;
    @Autowired private ThietKeCaNhanRepository designs;
    @Autowired private MucGioHangRepository cart;
    @Autowired private MaGiamGiaRepository vouchers;
    @Autowired private DonHangRepository orders;
    @Autowired private MaQrLoiChucRepository greetings;
    @Autowired private PaymentGateway gateway;
    @Autowired private PaymentService paymentService;
    @Autowired private InvoicePdfService invoices;
    private HopQua gift;

    @BeforeEach
    void createGift() {
        String code = UUID.randomUUID().toString().substring(0, 12);
        var category = new DanhMuc();
        category.setTenDanhMuc("Quà Tết");
        category.setDuongDanSlug(code);
        gift = new HopQua();
        gift.setDanhMuc(categories.save(category));
        gift.setMaSku(code);
        gift.setDuongDanSlug(code);
        gift.setTenHopQua("Hộp quà Tết");
        gift.setGiaCoBan(new BigDecimal("200000"));
        gift.setChoPhepCaNhanHoa(true);
    }

    @ParameterizedTest
    @CsvSource({"2,1,1", "8,1,1", "2,5,3"})
    void onlyOneBuyerCanReserveStock(int buyers, int stock, int quantity) throws Exception {
        saveStock(stock);
        var customers = new ArrayList<NguoiDung>();
        for (int i = 0; i < buyers; i++) {
            var customer = customer();
            addLine(customer, quantity, null);
            customers.add(customer);
        }
        race(customers, quantity, "409 OUT_OF_STOCK");
        verifyState(stock - quantity, 1, quantity, (buyers - 1) * quantity);
        for (var buyer : customers) {
            int orders = db.queryForObject("select count(*) from don_hang where ma_nguoi_dung = ?",
                    Integer.class, buyer.getMaNguoiDung());
            assertThat(cart.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(buyer.getMaNguoiDung()))
                    .hasSize(1 - orders);
        }
    }

    @Test
    void repeatedCheckoutConsumesCartOnlyOnce() throws Exception {
        saveStock(10);
        var buyer = customer();
        addLine(buyer, 2, null);
        race(Collections.nCopies(5, buyer), 2, "400 CART_EMPTY");
        verifyState(8, 1, 2, 0);
    }

    @Test
    void twoDesignsShareOneStockLimit() throws Exception {
        saveStock(3);
        var template = new MauThiep();
        template.setTenMauThiep("Thiệp");
        template.setDipLe("Tết");
        templates.save(template);
        var buyers = List.of(customer(), customer());
        for (var buyer : buyers) {
            for (int quantity : List.of(1, 2)) {
                var design = new ThietKeCaNhan();
                design.setNguoiDung(buyer);
                design.setHopQua(gift);
                design.setMauThiep(template);
                design.setDuLieuCanvas("{}");
                addLine(buyer, quantity, designs.save(design));
            }
        }
        race(buyers, 3, "409 OUT_OF_STOCK");
        verifyState(0, 1, 3, 3);
        assertThat(count("select count(distinct ma_thiet_ke) from chi_tiet_don where ma_hop_qua = ?")).isEqualTo(2);
    }

    @Test
    void missingOrChangedTotalPreservesCartStockAndVoucherUntilConfirmation() {
        saveStock(2);
        var buyer = customer();
        addLine(buyer, 1, null);
        var voucher = voucher(1);
        String token = jwt.generateAccessToken(buyer);
        var shipment = new OrderShipmentRequest("Anh Nam", "0901234567", "123 Lê Lợi", null, null,
                "TP.HCM", new BigDecimal("10.77"), new BigDecimal("106.70"), 1, null);
        var body = new java.util.HashMap<String, Object>();
        body.put("shipments", List.of(shipment));
        body.put("maVoucher", voucher.getMaCode());
        assertThat(post(token, "/api/v1/orders", body)).isEqualTo("400 VALIDATION_ERROR");
        body.put("tongThanhToanDaXem", -1);
        assertThat(post(token, "/api/v1/orders", body)).isEqualTo("400 VALIDATION_ERROR");
        for (int stale : List.of(154799, 154801)) {
            body.put("tongThanhToanDaXem", stale);
            assertThat(post(token, "/api/v1/orders", body)).isEqualTo("409 ORDER_TOTAL_CHANGED");
            assertUsage(voucher, 0);
            verifyState(2, 0, 0, 1);
        }
        body.put("tongThanhToanDaXem", new BigDecimal("154800.00"));
        assertThat(post(token, "/api/v1/orders", body)).isEqualTo("201");
        assertUsage(voucher, 1);
        verifyState(1, 1, 1, 0);
    }

    @Test
    void invalidVoucherRollsBackStockAndPreservesCart() {
        saveStock(2);
        var buyer = customer();
        addLine(buyer, 2, null);
        assertThat(checkout(jwt.generateAccessToken(buyer), 2, "INVALID132")).isEqualTo("400 INVALID_VOUCHER");
        verifyState(2, 0, 0, 2);
    }

    @Test
    void tenIndependentCartsCompeteForOneVoucherUse() throws Exception {
        var voucher = voucher(1);
        var buyers = new ArrayList<NguoiDung>();
        var gifts = new ArrayList<HopQua>();
        for (int i = 0; i < 10; i++) {
            if (i > 0) {
                createGift();
            }
            saveStock(1);
            var buyer = customer();
            addLine(buyer, 1, null);
            buyers.add(buyer);
            gifts.add(gift);
        }

        var results = submitTogether(buyers, token -> checkout(token, 1, voucher.getMaCode()));
        assertThat(results).containsOnlyOnce("201").containsOnly("201", "400 INVALID_VOUCHER");
        assertUsage(voucher, 1);
        for (int i = 0; i < buyers.size(); i++) {
            Long userId = buyers.get(i).getMaNguoiDung();
            Long giftId = gifts.get(i).getMaHopQua();
            boolean won = results.get(i).equals("201");
            assertThat(products.findById(giftId).orElseThrow().getTonKho()).isEqualTo(won ? 0 : 1);
            var lines = cart.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(userId);
            var discounts = db.queryForList("select giam_voucher from don_hang where ma_nguoi_dung = ?",
                    BigDecimal.class, userId);
            if (won) {
                assertThat(lines).isEmpty();
                assertThat(discounts).singleElement().satisfies(value ->
                        assertThat(value).isEqualByComparingTo("100000"));
                assertThat(db.queryForObject("select ma_voucher from don_hang where ma_nguoi_dung = ?",
                        Long.class, userId)).isEqualTo(voucher.getMaVoucher());
            } else {
                assertThat(discounts).isEmpty();
                assertThat(lines).singleElement().satisfies(line -> {
                    assertThat(line.getHopQua().getMaHopQua()).isEqualTo(giftId);
                    assertThat(line.getSoLuong()).isOne();
                });
            }
        }
    }

    @Test
    void duplicateCancellationReturnsOnlyOneUseAndAllowsOneNewOrder() throws Exception {
        var voucher = voucher(2);
        saveStock(5);
        var buyer = customer();
        for (var user : List.of(buyer, customer())) {
            addLine(user, 1, null);
            assertThat(checkout(jwt.generateAccessToken(user), 1, voucher.getMaCode())).isEqualTo("201");
        }
        assertUsage(voucher, 2);
        String code = db.queryForObject("select so_don_hang from don_hang where ma_nguoi_dung = ?",
                String.class, buyer.getMaNguoiDung());
        var results = submitTogether(Collections.nCopies(5, buyer), token -> cancel(token, code));
        assertThat(results).containsOnlyOnce("200").containsOnly("200", "400 ORDER_CANCEL_LOCKED");
        assertUsage(voucher, 1);
        assertThat(products.findById(gift.getMaHopQua()).orElseThrow().getTonKho()).isEqualTo(4);

        var next = customer();
        addLine(next, 1, null);
        assertThat(checkout(jwt.generateAccessToken(next), 1, voucher.getMaCode())).isEqualTo("201");
        assertThat(cancel(jwt.generateAccessToken(buyer), code)).isEqualTo("400 ORDER_CANCEL_LOCKED");
        assertUsage(voucher, 2);
        assertThat(products.findById(gift.getMaHopQua()).orElseThrow().getTonKho()).isEqualTo(3);
    }

    @Test
    void paidCancellationRestoresStockAndVoucherAndDisablesGreetingEvenAfterReplay() {
        saveStock(2);
        var buyer = customer();
        var template = new MauThiep();
        template.setTenMauThiep("Thiệp Tết");
        template.setDipLe("Tết");
        var design = new ThietKeCaNhan();
        design.setNguoiDung(buyer);
        design.setHopQua(gift);
        design.setMauThiep(templates.save(template));
        design.setDuLieuCanvas("{}");
        var greeting = new MaQrLoiChuc();
        greeting.setThietKeCaNhan(designs.save(design));
        greeting.setLoiChuc("Chúc mừng năm mới");
        greeting.setMaDuyNhat(UUID.randomUUID().toString());
        Long qrId = greetings.save(greeting).getMaQr();
        addLine(buyer, 1, design);
        var voucher = voucher(1);
        var token = jwt.generateAccessToken(buyer);
        Long userId = buyer.getMaNguoiDung();
        assertThat(checkout(token, 1, voucher.getMaCode())).isEqualTo("201");
        Long id = db.queryForObject("select ma_don_hang from don_hang where ma_nguoi_dung = ?", Long.class, userId);
        var order = orders.findById(id).orElseThrow();
        String code = order.getSoDonHang();
        assertThat(greetings.findById(qrId).orElseThrow().getDaKichHoat()).isFalse();
        assertUsage(voucher, 1);
        assertThat(products.findById(gift.getMaHopQua()).orElseThrow().getTonKho()).isOne();

        when(gateway.createPayment(any(DonHang.class), org.mockito.ArgumentMatchers.anyLong()))
                .thenAnswer(call -> new PayOsCreateResponse("https://example.org/payment", "qr",
                        call.getArgument(1, Long.class).toString(), order.getTongThanhToan()));
        when(gateway.verifyWebhookSignature(any())).thenReturn(true);
        String transaction = paymentService.createPayOsPayment(userId, code).maGiaoDich();
        var event = new PayOsWebhookRequest(code, transaction, order.getTongThanhToan(), "PAID", "test");
        paymentService.handlePayOsWebhook(event, "127.0.0.1");
        assertThat(greetings.findById(qrId).orElseThrow().getDaKichHoat()).isTrue();
        assertThat(invoices.generateInvoicePdf(userId, code)).startsWith("%PDF".getBytes(java.nio.charset.StandardCharsets.US_ASCII));

        assertThat(cancel(token, code)).isEqualTo("200");
        paymentService.handlePayOsWebhook(event, "127.0.0.1");
        assertThat(cancel(token, code)).isEqualTo("400 ORDER_CANCEL_LOCKED");
        assertThat(greetings.findById(qrId).orElseThrow().getDaKichHoat()).isFalse();
        assertThat(assertThrows(AppException.class, () -> invoices.generateInvoicePdf(userId, code)).getErrorCode())
                .isEqualTo(ErrorCode.INVOICE_NOT_AVAILABLE);
        assertThat(db.queryForObject("select trang_thai from thanh_toan where ma_don_hang = ?", String.class, id))
                .isEqualTo("REFUND_PENDING");
        assertUsage(voucher, 0);
        assertThat(products.findById(gift.getMaHopQua()).orElseThrow().getTonKho()).isEqualTo(2);
    }

    private MaGiamGia voucher(int limit) {
        var voucher = new MaGiamGia();
        voucher.setMaCode("TEST" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        voucher.setLoaiGiam("FIXED");
        voucher.setGiaTriGiam(new BigDecimal("100000"));
        voucher.setSoLuotToiDa(limit);
        voucher.setNgayBatDau(LocalDateTime.now().minusDays(1));
        voucher.setNgayHetHan(LocalDateTime.now().plusDays(1));
        return vouchers.save(voucher);
    }

    private void assertUsage(MaGiamGia voucher, int expected) {
        assertThat(vouchers.findById(voucher.getMaVoucher()).orElseThrow().getSoLuotDaDung()).isEqualTo(expected);
    }

    private void race(List<NguoiDung> buyers, int quantity, String rejection) throws Exception {
        var results = submitTogether(buyers, token -> checkout(token, quantity, null));
        assertThat(results).containsOnlyOnce("201").containsOnly("201", rejection);
    }

    private List<String> submitTogether(List<NguoiDung> buyers, Function<String, String> action) throws Exception {
        var start = new CyclicBarrier(buyers.size());
        var pool = Executors.newFixedThreadPool(buyers.size());
        try {
            var requests = new ArrayList<Future<String>>();
            for (var buyer : buyers) {
                String token = jwt.generateAccessToken(buyer);
                requests.add(pool.submit(() -> {
                    start.await(15, TimeUnit.SECONDS);
                    return action.apply(token);
                }));
            }
            var results = new ArrayList<String>();
            for (var request : requests) {
                results.add(request.get(45, TimeUnit.SECONDS));
            }
            return results;
        } finally {
            pool.shutdownNow();
        }
    }

    private String checkout(String token, int quantity, String voucher) {
        var shipment = new OrderShipmentRequest("Anh Nam", "0901234567", "123 Lê Lợi", null, null,
                "TP.HCM", new BigDecimal("10.77"), new BigDecimal("106.70"), quantity, null);
        long shipping = 54_800L + 5_000L * (quantity - 1);
        long discount = voucher == null ? 0 : 100_000L;
        var total = BigDecimal.valueOf(200_000L * quantity - discount + shipping);
        var body = new OrderCreateRequest(List.of(shipment), voucher, false, null, null, null, total);
        return post(token, "/api/v1/orders", body);
    }

    private String cancel(String token, String code) {
        return post(token, "/api/v1/orders/" + code + "/cancel", new OrderCancelRequest("Đổi địa chỉ"));
    }

    private String post(String token, String path, Object body) {
        var headers = new HttpHeaders();
        headers.setBearerAuth(token);
        var response = http.postForEntity(path, new HttpEntity<>(body, headers), JsonNode.class);
        return (response.getStatusCode().value() + " " + response.getBody().at("/error/code").asText()).strip();
    }

    private void verifyState(int stock, int orders, int sold, int remainingInCarts) {
        assertThat(products.findById(gift.getMaHopQua()).orElseThrow().getTonKho()).isEqualTo(stock);
        assertThat(count("select count(distinct ma_don_hang) from chi_tiet_don where ma_hop_qua = ?")).isEqualTo(orders);
        assertThat(count("select coalesce(sum(so_luong),0) from chi_tiet_don where ma_hop_qua = ?")).isEqualTo(sold);
        assertThat(count("select coalesce(sum(so_luong),0) from muc_gio_hang where ma_hop_qua = ?")).isEqualTo(remainingInCarts);
    }

    private int count(String sql) {
        return db.queryForObject(sql, Integer.class, gift.getMaHopQua());
    }

    private void saveStock(int stock) {
        gift.setTonKho(stock);
        gift = products.save(gift);
    }

    private NguoiDung customer() {
        var user = new NguoiDung();
        user.setHoTen("Khách hàng");
        user.setEmail(UUID.randomUUID() + "@example.com");
        user.setMatKhauBam("test");
        return users.save(user);
    }

    private void addLine(NguoiDung buyer, int quantity, ThietKeCaNhan design) {
        var line = new MucGioHang();
        line.setNguoiDung(buyer);
        line.setHopQua(gift);
        line.setThietKeCaNhan(design);
        line.setSoLuong(quantity);
        cart.save(line);
    }
}
