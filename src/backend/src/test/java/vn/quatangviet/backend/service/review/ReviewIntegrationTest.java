package vn.quatangviet.backend.service.review;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.quatangviet.backend.model.entity.*;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.service.auth.JwtService;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.payment.PaymentGateway;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "server.address=127.0.0.1")
@ActiveProfiles("test")
@MockitoBean(types = {MediaUploadService.class, BrevoEmailService.class, PaymentGateway.class})
class ReviewIntegrationTest {

    @LocalServerPort private int port;
    @Autowired private JwtService jwt;
    @Autowired private ObjectMapper mapper;
    @Autowired private JdbcTemplate db;
    @Autowired private NguoiDungRepository users;
    @Autowired private DanhMucRepository categories;
    @Autowired private HopQuaRepository products;
    @Autowired private DonHangRepository orders;
    @Autowired private ChiTietDonRepository lines;

    private static final HttpClient HTTP = HttpClient.newHttpClient();
    private static final String FIVE = "{\"soSao\":5,\"nhanXet\":\"  Đẹp  \"}";
    private NguoiDung buyer;
    private NguoiDung admin;
    private HopQua gift;
    private DonHang order;
    private String url;
    private String list;

    @BeforeEach
    void setup() {
        buyer = user("DOANH_NGHIEP");
        admin = user("ADMIN");
        var category = new DanhMuc();
        String slug = UUID.randomUUID().toString().substring(0, 12);
        category.setTenDanhMuc("Quà");
        category.setDuongDanSlug(slug);
        gift = new HopQua();
        gift.setDanhMuc(categories.save(category));
        gift.setMaSku(slug);
        gift.setTenHopQua("Quà");
        gift.setDuongDanSlug(slug);
        gift.setGiaCoBan(BigDecimal.TEN);
        gift.setTonKho(10);
        gift = products.save(gift);
        order = delivered();
        url = path(order);
        list = "/products/" + slug + "/reviews";
    }

    @Test
    void swaggerExposesReviewOperations() throws Exception {
        var docs = call("GET", "/v3/api-docs", null, "", 200).path("paths");
        assertThat(docs.path("/api/v1/products/{slug}/reviews").has("get")).isTrue();
        assertThat(docs.path("/api/v1/orders/{code}/reviews/{productId}").has("post")).isTrue();
        assertThat(docs.path("/api/v1/orders/{code}/reviews/{productId}").has("put")).isTrue();
        assertThat(docs.path("/api/v1/orders/{code}/reviews").has("get")).isTrue();
        assertThat(docs.path("/api/v1/admin/reviews").has("get")).isTrue();
        assertThat(docs.path("/api/v1/admin/reviews/{id}/visibility").has("patch")).isTrue();
        assertThat(send("GET", "/swagger-ui/index.html", null, "").statusCode()).isEqualTo(200);
    }

    @Test
    void onlyOwnerOfDeliveredOrderCanReviewPurchasedProduct() throws Exception {
        call("POST", url, null, FIVE, 401);
        call("POST", url, user("KHACH_HANG"), FIVE, 403);
        call("GET", url.substring(0, url.lastIndexOf('/')), admin, "", 403);
        call("POST", url + "0", buyer, FIVE, 400);
        call("PUT", url, buyer, FIVE, 404);
        for (var state : TrangThaiDon.values()) {
            if (state == TrangThaiDon.DELIVERED) continue;
            order.setTrangThai(state);
            orders.save(order);
            assertThat(call("POST", url, buyer, FIVE, 409).at("/error/code").asText()).isEqualTo("REVIEW_NOT_DELIVERED");
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "6", "2.5", "null", "\"4\"", "true"})
    void starsMustBeIntegersFromOneToFive(String value) throws Exception {
        assertThat(call("POST", url, buyer, "{\"soSao\":" + value + "}", 400)
                .at("/error/fields/soSao").isTextual()).isTrue();
    }

    @Test
    void concurrentSubmissionsForRepeatedProductAcceptOnlyOne() throws Exception {
        var gate = new CyclicBarrier(2);
        Callable<Integer> submit = () -> {
            gate.await(5, TimeUnit.SECONDS);
            return send("POST", url, buyer, FIVE).statusCode();
        };
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(submit);
            var b = pool.submit(submit);
            assertThat(List.of(a.get(15, TimeUnit.SECONDS), b.get(15, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(201, 409);
        }
        assertThat(call("GET", list, null, "", 200).at("/data/soDanhGia").asInt()).isOne();
    }

    @Test
    void moderateEditRestoreAndAggregateAcrossPages() throws Exception {
        call("GET", list + "?limit=51", null, "", 400);
        var created = call("POST", url, buyer, FIVE, 201);
        assertThat(created.at("/data/danhGia/nhanXet").asText()).isEqualTo("Đẹp");
        long id = created.at("/data/danhGia/maDanhGia").asLong();
        String visibility = "/admin/reviews/" + id + "/visibility";
        String hide = "{\"biAn\":true,\"lyDo\":\"Nội dung không phù hợp\"}";
        call("PATCH", visibility, buyer, hide, 403);
        call("PATCH", visibility, admin, "{\"biAn\":true}", 400);
        call("PATCH", visibility, admin, hide, 200);
        call("POST", url, buyer, FIVE, 409);
        call("PUT", url, user("KHACH_HANG"), FIVE, 403);
        assertThat(call("PUT", url, buyer, "{\"soSao\":2}", 200).at("/data/biAn").asBoolean()).isTrue();
        var empty = call("GET", list, null, "", 200);
        assertThat(empty.at("/data/soDanhGia").asInt()).isZero();
        assertThat(empty.at("/data/items").size()).isZero();
        assertThat(call("GET", "/admin/reviews?biAn=true", admin, "", 200).path("data").size()).isPositive();
        assertThat(call("GET", url.substring(0, url.lastIndexOf('/')), buyer, "", 200)
                .at("/data/0/biAn").asBoolean()).isTrue();
        call("PATCH", visibility, admin, "{\"biAn\":false,\"lyDo\":\"Đã kiểm tra lại\"}", 200);
        call("POST", path(delivered()), buyer, FIVE, 201);
        var visible = call("GET", list + "?limit=1", null, "", 200);
        assertThat(visible.at("/data/diemTrungBinh").asDouble()).isEqualTo(3.5);
        assertThat(visible.at("/data/soDanhGiaThap").asInt()).isOne();
        assertThat(visible.at("/meta/totalPages").asInt()).isEqualTo(2);
        assertThat(visible.at("/data/items").size()).isOne();
        assertThat(visible.toString()).doesNotContain("maDonHang", "maNguoiDung", "lyDoKiemDuyet", "email");
        assertThat(db.queryForObject("select count(*) from nhat_ky_an_toan where endpoint=?",
                Long.class, "/api/v1" + visibility)).isEqualTo(2L);
    }

    private NguoiDung user(String role) {
        var user = new NguoiDung();
        user.setHoTen("Khách thử");
        user.setEmail(UUID.randomUUID() + "@example.com");
        user.setMatKhauBam("test");
        user.setVaiTro(role);
        return users.save(user);
    }

    private DonHang delivered() {
        var purchase = new DonHang();
        purchase.setSoDonHang(UUID.randomUUID().toString().substring(0, 18).toUpperCase());
        purchase.setNguoiDung(buyer);
        purchase.setTrangThai(TrangThaiDon.DELIVERED);
        purchase = orders.save(purchase);
        for (int i = 0; i < 2; i++) {
            var line = new ChiTietDon();
            line.setDonHang(purchase);
            line.setHopQua(gift);
            line.setSoLuong(1);
            line.setDonGia(BigDecimal.TEN);
            line.setThanhTien(BigDecimal.TEN);
            line.setTenHopQuaLucDat("Quà");
            lines.save(line);
        }
        return purchase;
    }

    private String path(DonHang purchase) {
        return "/orders/" + purchase.getSoDonHang() + "/reviews/" + gift.getMaHopQua();
    }

    private JsonNode call(String method, String path, NguoiDung user, String body, int expected) throws Exception {
        var response = send(method, path, user, body);
        assertThat(response.statusCode()).as("%s %s", method, path).isEqualTo(expected);
        return mapper.readTree(response.body());
    }

    private HttpResponse<String> send(String method, String path, NguoiDung user, String body) throws Exception {
        String prefix = path.startsWith("/v3/") || path.startsWith("/swagger-ui/") ? "" : "/api/v1";
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + prefix + path))
                .timeout(Duration.ofSeconds(15)).header("Content-Type", "application/json")
                .method(method, HttpRequest.BodyPublishers.ofString(body));
        if (user != null) request.header("Authorization", "Bearer " + jwt.generateAccessToken(user));
        return HTTP.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
}
