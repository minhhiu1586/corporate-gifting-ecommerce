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
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.EnumSet;
import vn.quatangviet.backend.model.dto.chatbot.ChatQuestion;
import vn.quatangviet.backend.service.chatbot.ChatClassifier;
import vn.quatangviet.backend.service.chatbot.ChatGuard;
import vn.quatangviet.backend.service.chatbot.ChatService;
import vn.quatangviet.backend.service.chatbot.IntentProvider;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "server.address=127.0.0.1")
@ActiveProfiles("test")
@MockitoBean(types = {MediaUploadService.class, BrevoEmailService.class, PaymentGateway.class})
class RecommendationIntegrationTest {
    @MockitoBean private IntentProvider ai;
    @Autowired private RecommendationService catalog;

    @Test
    void replaysVietnameseScenariosAgainstCurrentCatalog() throws Exception {
        category.setDipLe("Tết");
        categories.save(category);
        var eligible = gift(100000, 100, true);
        var unavailable = gift(90000, 1, true);
        for (var product : List.of(eligible, unavailable)) {
            product.replaceRecipients(EnumSet.allOf(DoiTuongNhan.class));
            products.save(product);
        }
        var cases = Files.readAllLines(Path.of("../../tests/uc23-questions.psv"));
        assertThat(cases).hasSize(101);
        for (var row : cases.subList(1, cases.size())) {
            String[] fields = row.split("[|]", -1);
            var intent = mapper.createObjectNode().put("intent", fields[1]);
            if (!fields[3].isEmpty()) intent.put("soLuong", Integer.parseInt(fields[3]));
            if (!fields[4].isEmpty()) intent.put("nganSach", Long.parseLong(fields[4]));
            if (!fields[5].isEmpty()) intent.put("doiTuongNhan", fields[5]);
            if (!fields[6].isEmpty()) intent.put("canLogo", Boolean.parseBoolean(fields[6]));
            if (!fields[7].isEmpty()) intent.put("dipLe", fields[7]);
            var classifier = new ChatClassifier(question -> intent.toString());
            var service = new ChatService(classifier, new ChatGuard(1), catalog);
            var answer = service.ask(new ChatQuestion(fields[2], null), null, "local");
            assertThat(answer.tieuChi().intent().name()).as(fields[0]).isEqualTo(fields[1]);
            if (fields[3].isEmpty() || fields[4].isEmpty()) {
                assertThat(answer.goiY()).isEmpty();
                continue;
            }
            var expected = catalog.recommend(null, Integer.parseInt(fields[3]), Long.parseLong(fields[4]),
                    fields[7], Boolean.parseBoolean(fields[6]), fields[5]);
            assertThat(answer.goiY()).as(fields[0]).isNotEmpty().isEqualTo(expected);
            assertThat(answer.goiY()).allSatisfy(item -> {
                assertThat(item.maHopQua()).isNotEqualTo(unavailable.getMaHopQua());
                assertThat(item.tongDuKien()).isLessThanOrEqualTo(BigDecimal.valueOf(Long.parseLong(fields[4])));
            });
        }
    }

    @Test
    void chatUsesCatalogAndExposesSwagger() throws Exception {
        assertThat(mapper.readTree(get("/v3/api-docs", false, 200).body())
                .at("/paths/~1api~1v1~1chatbot/post").isObject()).isTrue();
        gift(120000, 100, false);
        gift(100000, 49, false);
        org.mockito.Mockito.when(ai.classify("Chọn 50 hộp quà"))
                .thenReturn("{\"intent\":\"GIFT\",\"soLuong\":50}");
        org.mockito.Mockito.when(ai.classify("Chọn quà. Tổng 10 triệu"))
                .thenReturn("{\"intent\":\"GIFT\",\"nganSach\":10000000}");
        JsonNode first = chat("Chọn 50 hộp quà", null, 200);
        assertThat(first.path("traLoi").asText()).contains("ngân sách");
        String session = first.path("maPhien").asText();
        JsonNode second = chat("Tổng 10 triệu", session, 200);
        var result = second.path("goiY");
        assertThat(result.size()).isPositive();
        assertThat(result).isEqualTo(mapper.readTree(get(PATH + "?soLuong=50&nganSach=10000000", false, 200)
                .body()).path("data"));
        assertThat(chat("Viết code quà", null, 200).at("/tieuChi/intent").asText()).isEqualTo("OUT_OF_SCOPE");
        chat(" ", null, 400);
        chat("Chọn quà", UUID.randomUUID().toString(), 400);
        assertThat(chat("Chọn quà", null, 200).at("/tieuChi/intent").asText()).isEqualTo("UNAVAILABLE");
        chat("Chọn quà", null, 429);
    }

    private JsonNode chat(String question, String session, int status) throws Exception {
        var input = mapper.createObjectNode().put("cauHoi", question);
        if (session != null) input.put("maPhien", session);
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/chatbot"))
                .header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(input.toString())).build();
        var response = HTTP.send(request, HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).as(response.body()).isEqualTo(status);
        return mapper.readTree(response.body()).path("data");
    }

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
        createCategory();
    }

    private void createCategory() {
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

    @Autowired private vn.quatangviet.backend.repository.analytics.NhatKyHanhViRepository events;
    @Autowired @org.springframework.beans.factory.annotation.Qualifier("analyticsClock") private java.time.Clock clock;
    private static final String RECENT = "/api/v1/me/recently-viewed";
    private static final String PERSONAL = "/api/v1/me/recommendations";
    private static final String BEST = PATH + "/best-sellers";

    @Test
    void discoveryRoutesHaveSwaggerContracts() throws Exception {
        var paths = mapper.readTree(get("/v3/api-docs", false, 200).body()).path("paths");
        for (String path : List.of(RECENT, PERSONAL, BEST, "/api/v1/products/{slug}/similar")) {
            assertThat(paths.path(path).has("get")).isTrue();
        }
    }

    @Test
    void similarMatchesCategoryAndClosestPriceWithoutSourceOrUnavailableGifts() throws Exception {
        var source = gift(100, 4, true);
        var farther = gift(75, 3, true);
        gift(100, 0, true);
        var closest = gift(101, 4, false);
        String url = "/api/v1/products/" + source.getDuongDanSlug() + "/similar";
        assertThat(ids(url, false)).containsExactly(closest.getMaHopQua(), farther.getMaHopQua());
        category.setTrangThai(false);
        categories.save(category);
        get(url, false, 404);
    }

    @Test
    void bestSellersCountOnlyDeliveredBoxesAndLimitToEight() throws Exception {
        var top = gift(120, 1, true);
        var next = gift(100, 1, true);
        sale(top, 80, 5, false);
        sale(top, 70, 5, false);
        sale(next, 140, 5, false);
        sale(gift(50, 0, true), 180, 5, false);
        sale(gift(50, 1, true), 200, 0, false);
        for (int i = 0; i < 9; i++) sale(gift(100, 2, true), 2, 4, false);
        assertThat(ids(BEST, false)).hasSize(8).startsWith(top.getMaHopQua(), next.getMaHopQua());
        assertThat(ids(PERSONAL, true)).hasSize(8).doesNotHaveDuplicates();
    }

    @Test
    void oldAccessTokenCannotRetainAdminOrDisabledAccess() throws Exception {
        var admin = user("ADMIN");
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/admin/ping"))
                .header("Authorization", "Bearer " + jwt.generateAccessToken(admin)).build();
        assertThat(HTTP.send(request, HttpResponse.BodyHandlers.ofString()).statusCode()).isEqualTo(200);
        admin.setVaiTro("KHACH_HANG");
        users.saveAndFlush(admin);
        assertThat(HTTP.send(request, HttpResponse.BodyHandlers.ofString()).statusCode()).isEqualTo(401);
        admin.setTrangThai("INACTIVE");
        users.saveAndFlush(admin);
        assertThat(HTTP.send(request, HttpResponse.BodyHandlers.ofString()).statusCode()).isEqualTo(403);
    }

    @Test
    void privateListsRequireActiveBuyer() throws Exception {
        for (String path : List.of(RECENT, PERSONAL)) get(path, false, 401);
        buyer = user("ADMIN");
        for (String path : List.of(RECENT, PERSONAL)) get(path, true, 403);
        buyer = user("KHACH_HANG");
        buyer.setTrangThai("INACTIVE");
        buyer = users.save(buyer);
        for (String path : List.of(RECENT, PERSONAL)) get(path, true, 403);
    }

    @Test
    void recentUsesLatestViewPerGiftAndOnlyOwnAccount() throws Exception {
        var other = user("DOANH_NGHIEP");
        var first = gift(100, 1, true);
        var second = gift(150, 1, true);
        view(first, buyer, 5);
        view(second, buyer, 3);
        view(first, buyer, 2);
        view(first, other, 1);
        view(gift(100, 1, true), other, 1);
        view(gift(100, 1, true), null, 1);
        view(gift(100, 1, true), buyer, 31);
        view(gift(100, 0, true), buyer, 1);
        assertThat(ids(RECENT, true)).containsExactly(first.getMaHopQua(), second.getMaHopQua());
        buyer = user("KHACH_HANG");
        assertThat(ids(RECENT, true)).isEmpty();
    }

    @Test
    void purchasesAndViewsPreferRelevantCategoriesBeforeFallback() throws Exception {
        var bought = gift(80, 1, true);
        sale(bought, 1, 5, false);
        var related = gift(100, 1, true);
        createCategory();
        var viewed = gift(200, 1, true);
        var alternative = gift(190, 1, true);
        view(viewed, buyer, 1);
        var ids = ids(PERSONAL, true);
        assertThat(ids.subList(0, 3)).containsExactlyInAnyOrder(
                bought.getMaHopQua(), related.getMaHopQua(), alternative.getMaHopQua());
        buyer = user("KHACH_HANG");
        assertThat(ids(PERSONAL, true)).startsWith(ids(BEST, false).toArray(Long[]::new));
    }

    private void view(HopQua gift, NguoiDung owner, int daysAgo) {
        var event = new NhatKyHanhVi();
        event.setNguoiDung(owner);
        event.setMaPhien(UUID.randomUUID().toString());
        event.setMaDoiTuong(gift.getMaHopQua());
        event.setLoaiSuKien("product_view");
        event.setThoiDiem(java.time.LocalDateTime.now(clock).minusDays(daysAgo));
        events.save(event);
    }

    private List<Long> ids(String path, boolean authenticated) throws Exception {
        var response = get(path, authenticated, 200);
        if (authenticated) assertThat(response.headers().firstValue("Cache-Control")).hasValue("no-store");
        var data = mapper.readTree(response.body()).at("/data/items");
        assertThat(data.isArray()).isTrue();
        assertThat(data.toString()).doesNotContain("maNguoiDung", "maPhien", "maDonHang");
        return data.findValues("maHopQua").stream().map(JsonNode::asLong).toList();
    }

    @Test
    void recipientFilterOnlyReturnsMatchingGiftsAndPreservesUnfilteredResults() throws Exception {
        var tagged = gift(100, 80, true);
        gift(100, 80, true);
        var admin = user("ADMIN");
        String path = "/api/v1/admin/products/" + tagged.getMaHopQua();
        String labels = "{\"doiTuongNhan\":[\"NHAN_VIEN\",\"DOI_TAC\"]}";
        writeProduct("PATCH", path, labels, buyer, 403);
        writeProduct("PATCH", path, labels, admin, 200);
        assertThat(items("5000", false).size()).isEqualTo(2);
        for (String label : List.of("NHAN_VIEN", "DOI_TAC")) {
            var matches = items("5000&doiTuongNhan=" + label, false);
            assertThat(matches.size()).isOne();
            assertThat(matches.at("/0/maHopQua").asLong()).isEqualTo(tagged.getMaHopQua());
        }
        assertThat(items("5000&doiTuongNhan=THAY_CO", false).size()).isZero();
        assertThat(items("4999&doiTuongNhan=DOI_TAC", false).size()).isZero();
        get(query + "5000&doiTuongNhan=UNKNOWN", false, 400);
        get(query + "5000&doiTuongNhan=", false, 400);
    }

    @Test
    void adminCreatesReplacesAndClearsLabelsWithoutBreakingOlderClients() throws Exception {
        var admin = user("ADMIN");
        String path = "/api/v1/admin/products";
        String sku = UUID.randomUUID().toString().substring(0, 12);
        String body = """
                {"maDanhMuc":%d,"maSku":"%s","tenHopQua":"Gift %s","giaCoBan":200000,
                 "tonKho":50,"doiTuongNhan":["THAY_CO","BAN_BE"]}
                """.formatted(category.getMaDanhMuc(), sku, sku);
        var product = writeProduct("POST", path, body, admin, 201);
        String edit = path + "/" + product.get("maHopQua").asLong();
        String detail = "/api/v1/products/" + product.get("duongDanSlug").asText();
        var labels = product.get("doiTuongNhan");
        assertThat(labels.toString()).isEqualTo("[\"BAN_BE\",\"THAY_CO\"]");
        for (String patch : List.of("{\"tonKho\":60}", "{\"doiTuongNhan\":null}")) {
            assertThat(writeProduct("PATCH", edit, patch, admin, 200).get("doiTuongNhan")).isEqualTo(labels);
        }
        for (String invalid : List.of("[\"DOI_TAC\",\"DOI_TAC\"]", "[null]", "[\"KHAC\"]", "[1]")) {
            writeProduct("PATCH", edit, "{\"doiTuongNhan\":" + invalid + "}", admin, 400);
        }
        assertThat(mapper.readTree(get(detail, false, 200).body()).at("/data/doiTuongNhan")).isEqualTo(labels);
        var changed = writeProduct("PATCH", edit, "{\"doiTuongNhan\":[\"GIA_DINH\"]}", admin, 200);
        assertThat(changed.get("doiTuongNhan").toString()).isEqualTo("[\"GIA_DINH\"]");
        writeProduct("PATCH", edit, "{\"doiTuongNhan\":[]}", admin, 200);
        assertThat(mapper.readTree(get(detail, false, 200).body()).at("/data/doiTuongNhan").isEmpty()).isTrue();
    }

    private JsonNode writeProduct(String method, String path, String body, NguoiDung user, int status) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
                .timeout(Duration.ofSeconds(20)).header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + jwt.generateAccessToken(user))
                .method(method, HttpRequest.BodyPublishers.ofString(body)).build();
        var result = HTTP.send(request, HttpResponse.BodyHandlers.ofString());
        assertThat(result.statusCode()).as(path).isEqualTo(status);
        return mapper.readTree(result.body()).get("data");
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

    @Test
    void inactiveCategoryBlocksDetailAndCart() throws Exception {
        var product = gift(200000, 3, true);
        category.setTrangThai(false);
        categories.save(category);
        get("/api/v1/products/" + product.getDuongDanSlug(), false, 404);
        writeProduct("POST", "/api/v1/cart/items", "{\"maHopQua\":" + product.getMaHopQua()
                + ",\"soLuong\":1}", buyer, 409);
    }

    @Test
    void validatesWholeVndAndProtectsPremiumThreshold() throws Exception {
        var admin = user("ADMIN");
        var product = gift(222222, 50, true);
        String path = "/api/v1/admin/products/" + product.getMaHopQua();
        for (String invalid : List.of("0.01", "1.5", "10000000000")) {
            writeProduct("PATCH", path, "{\"giaCoBan\":" + invalid + "}", admin, 400);
            writeProduct("PATCH", path, "{\"giaNiemYet\":" + invalid + "}", admin, 400);
        }
        tier(product, 30, 10);
        var quote = items("12000000&canLogo=true", false).get(0);
        assertThat(quote.get("tongDuKien").asLong()).isEqualTo(10999990L);
        assertThat(pricing.boxDiscount(BigDecimal.ONE, BigDecimal.valueOf(90), 1)).isEqualByComparingTo("0");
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
