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

    @Autowired private MediaUploadService media;
    @Autowired private ReviewPhotoStorage storage;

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
    void publicStoreReviewsFilterAndHide() throws Exception {
        String path = "/reviews?stars=5&limit=1";
        long before = call("GET", path, null, "", 200).at("/meta/total").asLong();
        call("POST", url, buyer, FIVE, 201);
        var result = call("GET", path, null, "", 200);
        assertThat(result.at("/meta/total").asLong()).isEqualTo(before + 1);
        assertThat(result.at("/data/theoSao/5").asLong()).isEqualTo(before + 1);
        assertThat(result.at("/data/items/0/soSao").asInt()).isEqualTo(5);
        assertThat(result.at("/data/items/0/duongDanSlug").asText()).isEqualTo(gift.getDuongDanSlug());
        db.update("update danh_gia_hop_qua set bi_an=true where ma_hop_qua=?", gift.getMaHopQua());
        assertThat(call("GET", path, null, "", 200).at("/meta/total").asLong()).isEqualTo(before);
        call("GET", "/reviews?stars=6", null, "", 400);
        call("GET", "/reviews?page=0", null, "", 400);
    }

    private HttpResponse<String> upload(String method, String suffix, NguoiDung owner) throws Exception {
        String body = "--qtv\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.png\"\r\n"
                + "Content-Type: image/png\r\n\r\nmock\r\n--qtv--\r\n";
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1" + url + "/photos" + suffix))
                .timeout(Duration.ofSeconds(15)).header("Content-Type", "multipart/form-data; boundary=qtv")
                .header("Authorization", "Bearer " + jwt.generateAccessToken(owner))
                .method(method, HttpRequest.BodyPublishers.ofString(body));
        return HTTP.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private void preparePhotos() throws Exception {
        call("POST", url, buyer, FIVE, 201);
        org.mockito.Mockito.when(media.uploadReviewPhoto(org.mockito.Mockito.any(), org.mockito.Mockito.anyString()))
                .thenAnswer(invocation -> "https://example.org/" + invocation.getArgument(1));
    }

    @Test
    void ownerCanReplaceAndRemoveWithoutExposingCloudIdentifiers() throws Exception {
        preparePhotos();
        var other = user("KHACH_HANG");
        assertThat(upload("POST", "", other).statusCode()).isEqualTo(403);
        var added = upload("POST", "", buyer);
        assertThat(added.statusCode()).isEqualTo(201);
        String suffix = "/" + mapper.readTree(added.body()).at("/data/maAnh").asLong();
        call("DELETE", url + "/photos" + suffix, other, "", 403);
        var replaced = upload("PUT", suffix, buyer);
        assertThat(replaced.statusCode()).isEqualTo(200);
        var item = call("GET", list, null, "", 200).at("/data/items/0");
        assertThat(item.get("anh").size()).isOne();
        assertThat(item.at("/anh/0")).isEqualTo(mapper.readTree(replaced.body()).get("data"));
        assertThat(item.at("/anh/0").has("publicId")).isFalse();
        call("DELETE", url + "/photos" + suffix, buyer, "", 404);
        call("DELETE", url + "/photos/" + item.at("/anh/0/maAnh").asLong(), buyer, "", 200);
        assertThat(call("GET", list, null, "", 200).at("/data/items/0/anh").size()).isZero();
        storage.cleanup();
        org.mockito.Mockito.verify(media, org.mockito.Mockito.atLeast(2)).destroyReviewPhoto(org.mockito.Mockito.anyString());
    }

    @Test
    void failedReplacementKeepsExistingPhotoAndStars() throws Exception {
        preparePhotos();
        var added = mapper.readTree(upload("POST", "", buyer).body()).get("data");
        org.mockito.Mockito.doThrow(new vn.quatangviet.backend.exception.AppException(
                vn.quatangviet.backend.exception.ErrorCode.UPLOAD_UNAVAILABLE))
                .when(media).uploadReviewPhoto(org.mockito.Mockito.any(), org.mockito.Mockito.anyString());
        assertThat(upload("PUT", "/" + added.get("maAnh"), buyer).statusCode()).isEqualTo(503);
        var item = call("GET", list, null, "", 200).at("/data/items/0");
        assertThat(item.at("/anh/0")).isEqualTo(added);
        assertThat(item.get("soSao").asInt()).isEqualTo(5);
        assertThat(item.get("nhanXet").asText()).isEqualTo("Đẹp");
    }

    @Test
    void onlyOneConcurrentUploadGetsLastSlot() throws Exception {
        preparePhotos();
        for (int i = 0; i < 4; i++) assertThat(upload("POST", "", buyer).statusCode()).isEqualTo(201);
        var gate = new CyclicBarrier(2);
        org.mockito.Mockito.doAnswer(invocation -> {
            gate.await(8, TimeUnit.SECONDS);
            return "https://example.org/" + invocation.getArgument(1);
        }).when(media).uploadReviewPhoto(org.mockito.Mockito.any(), org.mockito.Mockito.anyString());
        try (var pool = Executors.newFixedThreadPool(2)) {
            Callable<Integer> add = () -> upload("POST", "", buyer).statusCode();
            var a = pool.submit(add);
            var b = pool.submit(add);
            assertThat(List.of(a.get(), b.get())).containsExactlyInAnyOrder(201, 409);
        }
        assertThat(call("GET", list, null, "", 200).at("/data/items/0/anh").size()).isEqualTo(5);
    }

    @Test
    void validateImagesBeforeUpload() throws Exception {
        var validator = new MediaUploadService("", "", "", "");
        var bytes = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(8, 8, 1), "png", bytes);
        validator.validateReviewPhoto(new org.springframework.mock.web.MockMultipartFile("file", bytes.toByteArray()));
        for (var invalid : List.of(new byte[0], java.util.Arrays.copyOf(bytes.toByteArray(), 10), new byte[5242881])) {
            org.assertj.core.api.Assertions.assertThatThrownBy(() -> validator.validateReviewPhoto(
                    new org.springframework.mock.web.MockMultipartFile("file", invalid)))
                    .isInstanceOf(vn.quatangviet.backend.exception.AppException.class);
        }
    }

    @Test
    void swaggerExposesReviewOperations() throws Exception {
        var docs = call("GET", "/v3/api-docs", null, "", 200).path("paths");
        assertThat(docs.path("/api/v1/products/{slug}/reviews").has("get")).isTrue();
        assertThat(docs.path("/api/v1/orders/{code}/reviews/{productId}").has("post")).isTrue();
        assertThat(docs.path("/api/v1/orders/{code}/reviews/{productId}").has("put")).isTrue();
        assertThat(docs.path("/api/v1/orders/{code}/reviews").has("get")).isTrue();
        var photos = "/api/v1/orders/{code}/reviews/{productId}/photos";
        assertThat(docs.path(photos).has("post")).isTrue();
        assertThat(docs.path(photos + "/{photoId}").has("put")).isTrue();
        assertThat(docs.path(photos + "/{photoId}").has("delete")).isTrue();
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
