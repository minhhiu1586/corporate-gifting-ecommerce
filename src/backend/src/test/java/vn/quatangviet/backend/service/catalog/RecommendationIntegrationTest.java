package vn.quatangviet.backend.service.catalog;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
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

import vn.quatangviet.backend.service.order.PricingCalculator;
import vn.quatangviet.backend.service.premium.PremiumPlan;
import vn.quatangviet.backend.repository.premium.GiaoDichPremiumRepository;
import vn.quatangviet.backend.repository.review.DanhGiaHopQuaRepository;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "server.address=127.0.0.1")
@ActiveProfiles("test")
@MockitoBean(types = {MediaUploadService.class, BrevoEmailService.class, PaymentGateway.class})
class RecommendationIntegrationTest {

    @LocalServerPort private int port;
    @Autowired private JwtService jwt;
    @Autowired private ObjectMapper mapper;
    @Autowired private NguoiDungRepository users;
    @Autowired private DanhMucRepository categories;
    @Autowired private HopQuaRepository products;
    @Autowired private DonHangRepository orders;
    @Autowired private ChiTietDonRepository lines;


    @Autowired private ChietKhauSoLuongRepository tiers;
    @Autowired private DanhGiaHopQuaRepository reviews;
    @Autowired private GiaoDichPremiumRepository plans;
    @Autowired private PricingCalculator pricing;
    private static final String PATH = "/api/v1/products/recommendations";
    private static final HttpClient HTTP = HttpClient.newHttpClient();
    private NguoiDung buyer;
    private DanhMuc category;
    private String query;

    @BeforeEach
    void setup() {
        buyer = user("KHACH_HANG");
        String event = UUID.randomUUID().toString();
        category = new DanhMuc();
        category.setTenDanhMuc("Quà");
        category.setDuongDanSlug(event);
        category.setDipLe(event);
        category = categories.save(category);
        query = PATH + "?dipLe=" + event.toUpperCase() + "&soLuong=50&nganSach=";
    }

    @Test
    void validatesRequestAndExposesSwagger() throws Exception {
        assertThat(get("/swagger-ui/index.html", false, 200).body()).contains("Swagger UI");
        assertThat(mapper.readTree(get("/v3/api-docs", false, 200).body()).path("paths").path(PATH).has("get")).isTrue();
        for (String params : List.of("soLuong=1", "nganSach=100", "soLuong=0&nganSach=1",
                "soLuong=2.5&nganSach=10", "soLuong=1&nganSach=-1", "soLuong=1&nganSach=10&canLogo=abc")) {
            get(PATH + "?" + params, false, 400);
        }
    }

    @Test
    void filtersStockCategoryAndLogo() throws Exception {
        gift(100, 49, true);
        gift(100, 50, false);
        var inactive = gift(100, 50, true);
        inactive.setTrangThai("INACTIVE");
        products.save(inactive);
        assertThat(items("10000000&canLogo=true", false).size()).isZero();
        assertThat(items("10000000", false).size()).isOne();
        category.setTrangThai(false);
        categories.save(category);
        assertThat(items("10000000", false).size()).isZero();
    }

    @Test
    void freeDesignAtExactlyTenMillion() throws Exception {
        gift(200000, 50, true);
        var row = items("10000000&canLogo=true", false).get(0);
        assertThat(row.get("tongPhuPhiPremium").asLong()).isZero();
        assertThat(row.get("tongDuKien").asLong()).isEqualTo(10000000);
        assertThat(row.get("diemTrungBinh").isNull()).isTrue();
    }

    @Test
    void discountCanRemoveWaiverAndMembershipRestoresIt() throws Exception {
        var product = gift(200000, 50, true);
        tier(product, 10, 3);
        tier(product, 50, 5);
        tier(product, 51, 30);
        assertThat(items("10499999&canLogo=true", false).size()).isZero();
        var quote = items("10500000&canLogo=true", false).get(0);
        assertThat(quote.get("giamTheoSoLuong").asLong()).isEqualTo(500000);
        assertThat(quote.get("tongPhuPhiPremium").asLong()).isEqualTo(1000000);
        var line = new MucGioHang();
        line.setHopQua(product);
        line.setSoLuong(50);
        var design = new ThietKeCaNhan();
        design.setDungGoiPremium(true);
        line.setThietKeCaNhan(design);
        assertThat(pricing.calculateCart(buyer.getMaNguoiDung(), List.of(line)).tongTamTinhThanhToan())
                .isEqualByComparingTo(quote.get("tongDuKien").decimalValue());
        var now = PremiumPlan.now();
        var plan = new GiaoDichPremium(buyer, PremiumPlan.PRICE, now);
        plan.activate(now, null, PremiumPlan.DAYS);
        plans.save(plan);
        var member = items("9500000&canLogo=true", true).get(0);
        assertThat(member.get("tongDuKien").asLong()).isEqualTo(9500000);
        assertThat(member.get("tongPhuPhiPremium").asLong()).isZero();
        assertThat(items("9500000&canLogo=true", false).size()).isZero();
    }

    @Test
    void ranksByDeliveredBoxesThenVisibleStarsAndCountAfterBudgetFilter() throws Exception {
        sale(gift(500000, 100, true), 100, 5, false);
        sale(gift(100, 100, true), 90, 0, false);
        sale(gift(100, 100, true), 4, 2, false);
        var popular = gift(100, 100, true);
        sale(popular, 3, 5, false);
        sale(popular, 1, 1, true);
        var rated = gift(100, 100, true);
        sale(rated, 2, 5, false);
        sale(rated, 2, 5, false);
        var best = gift(100, 100, true);
        sale(best, 5, 1, false);
        var data = items("5000", false);
        assertThat(data.size()).isEqualTo(3);
        assertThat(data.at("/0/maHopQua").asLong()).isEqualTo(best.getMaHopQua());
        assertThat(data.at("/1/maHopQua").asLong()).isEqualTo(rated.getMaHopQua());
        assertThat(data.at("/2/maHopQua").asLong()).isEqualTo(popular.getMaHopQua());
        assertThat(data.at("/2/soDanhGia").asLong()).isOne();
        assertThat(data.at("/2/diemTrungBinh").asDouble()).isEqualTo(5);
    }

    private void sale(HopQua gift, int quantity, int stars, boolean hidden) {
        var order = new DonHang();
        order.setSoDonHang(UUID.randomUUID().toString().substring(0, 18));
        order.setNguoiDung(buyer);
        order.setTrangThai(stars == 0 ? TrangThaiDon.CANCELLED : TrangThaiDon.DELIVERED);
        order = orders.save(order);
        var line = new ChiTietDon();
        line.setDonHang(order);
        line.setHopQua(gift);
        line.setTenHopQuaLucDat("Quà");
        line.setSoLuong(quantity);
        line.setDonGia(gift.getGiaCoBan());
        line.setThanhTien(gift.getGiaCoBan().multiply(BigDecimal.valueOf(quantity)));
        lines.save(line);
        if (stars > 0) {
            var review = new DanhGiaHopQua(order, gift, stars, null);
            if (hidden) review.moderate(true, "Ẩn thử");
            reviews.save(review);
        }
    }

    private HopQua gift(long price, int stock, boolean customizable) {
        var gift = new HopQua();
        String slug = UUID.randomUUID().toString().substring(0, 12);
        gift.setDanhMuc(category);
        gift.setMaSku(slug);
        gift.setTenHopQua("Quà");
        gift.setDuongDanSlug(slug);
        gift.setGiaCoBan(BigDecimal.valueOf(price));
        gift.setTonKho(stock);
        gift.setChoPhepCaNhanHoa(customizable);
        return products.save(gift);
    }

    private void tier(HopQua gift, int min, long percent) {
        var tier = new ChietKhauSoLuong();
        tier.setHopQua(gift);
        tier.setSoLuongToiThieu(min);
        tier.setPhanTramGiam(BigDecimal.valueOf(percent));
        tiers.save(tier);
    }

    private JsonNode items(String filters, boolean member) throws Exception {
        var response = get(query + filters, member, 200);
        assertThat(response.headers().firstValue("Cache-Control")).hasValue("no-store");
        return mapper.readTree(response.body()).get("data");
    }

    private HttpResponse<String> get(String path, boolean member, int status) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).timeout(Duration.ofSeconds(20));
        if (member) request.header("Authorization", "Bearer " + jwt.generateAccessToken(buyer));
        var result = HTTP.send(request.build(), HttpResponse.BodyHandlers.ofString());
        assertThat(result.statusCode()).as(path).isEqualTo(status);
        return result;
    }

    private NguoiDung user(String role) {
        var user = new NguoiDung();
        user.setHoTen("Khách thử");
        user.setEmail(UUID.randomUUID() + "@example.com");
        user.setMatKhauBam("test");
        user.setVaiTro(role);
        return users.save(user);
    }
}
