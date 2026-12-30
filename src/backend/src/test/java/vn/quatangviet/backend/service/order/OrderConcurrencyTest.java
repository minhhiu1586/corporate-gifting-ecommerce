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
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MauThiep;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.MauThiepRepository;
import vn.quatangviet.backend.repository.design.ThietKeCaNhanRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;
import vn.quatangviet.backend.service.auth.JwtService;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.payment.PaymentGateway;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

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
    void invalidVoucherRollsBackStockAndPreservesCart() {
        saveStock(2);
        var buyer = customer();
        addLine(buyer, 2, null);
        assertThat(checkout(jwt.generateAccessToken(buyer), 2, "INVALID132")).isEqualTo("400 INVALID_VOUCHER");
        verifyState(2, 0, 0, 2);
    }

    private void race(List<NguoiDung> buyers, int quantity, String rejection) throws Exception {
        var start = new CyclicBarrier(buyers.size());
        var pool = Executors.newFixedThreadPool(buyers.size());
        try {
            var requests = new ArrayList<Future<String>>();
            for (var buyer : buyers) {
                String token = jwt.generateAccessToken(buyer);
                requests.add(pool.submit(() -> {
                    start.await(15, TimeUnit.SECONDS);
                    return checkout(token, quantity, null);
                }));
            }
            var results = new ArrayList<String>();
            for (var request : requests) {
                results.add(request.get(45, TimeUnit.SECONDS));
            }
            var expected = new ArrayList<>(Collections.nCopies(buyers.size() - 1, rejection));
            expected.add("201");
            assertThat(results).containsExactlyInAnyOrderElementsOf(expected);
        } finally {
            pool.shutdownNow();
        }
    }

    private String checkout(String token, int quantity, String voucher) {
        var shipment = new OrderShipmentRequest("Anh Nam", "0901234567", "123 Lê Lợi", null, null,
                "TP.HCM", new BigDecimal("10.77"), new BigDecimal("106.70"), quantity, null);
        var body = new OrderCreateRequest(List.of(shipment), voucher, false, null, null, null);
        var headers = new HttpHeaders();
        headers.setBearerAuth(token);
        var response = http.postForEntity("/api/v1/orders", new HttpEntity<>(body, headers), JsonNode.class);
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
