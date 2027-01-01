package vn.quatangviet.analyticscheck;

import jakarta.persistence.EntityManager;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.hibernate.Session;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.data.domain.Sort;
import org.springframework.http.*;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import vn.quatangviet.backend.config.OpenApiConfig;
import vn.quatangviet.backend.controller.analytics.EventTrackingController;
import vn.quatangviet.backend.exception.GlobalExceptionHandler;
import vn.quatangviet.backend.model.dto.analytics.BehaviorSummary;
import vn.quatangviet.backend.model.entity.*;
import vn.quatangviet.backend.repository.analytics.NhatKyHanhViRepository;
import vn.quatangviet.backend.security.JwtAuthenticationFilter;
import vn.quatangviet.backend.security.AccountAccess;
import vn.quatangviet.backend.security.RestSecurityExceptionHandler;
import vn.quatangviet.backend.security.SecurityConfig;
import vn.quatangviet.backend.service.analytics.*;
import vn.quatangviet.backend.service.auth.JwtService;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.sql.PreparedStatement;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.*;
import java.util.stream.StreamSupport;

import static org.junit.jupiter.api.Assertions.*;

/** Opt-in real HTTP + real MySQL test. Run only through tests/analytics/verify_mysql.py. */
@SpringBootTest(classes = EventTrackingMySqlIT.AnalyticsTestApplication.class,
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"spring.jpa.hibernate.ddl-auto=create-only", "spring.jpa.show-sql=false",
                "spring.jpa.properties.hibernate.format_sql=false", "spring.datasource.username=root",
                "spring.datasource.hikari.data-source-properties.useSSL=false",
                "spring.datasource.hikari.data-source-properties.allowPublicKeyRetrieval=true",
                "spring.datasource.hikari.data-source-properties.serverTimezone=Asia/Ho_Chi_Minh",
                "spring.datasource.hikari.data-source-properties.characterEncoding=UTF-8",
                "spring.datasource.password=", "app.jwt.secret=M53-local-test-secret-at-least-32-bytes-long",
                "app.jwt.access-expiration-ms=1800000", "app.jwt.refresh-expiration-ms=604800000",
                "app.cors.allowed-origins=http://localhost:3000"})
class EventTrackingMySqlIT {
    @Configuration(proxyBeanMethods = false)
    @EnableAutoConfiguration
    @EntityScan(basePackageClasses = NhatKyHanhVi.class)
    @EnableJpaRepositories(basePackages = {"vn.quatangviet.backend.repository.analytics",
            "vn.quatangviet.backend.repository.auth", "vn.quatangviet.backend.repository.catalog"})
    @Import({EventTrackingController.class, EventTrackingService.class, EventTrackingWriter.class,
            BehaviorAnalyticsService.class, AnalyticsConfiguration.class, SecurityConfig.class,
            JwtAuthenticationFilter.class, AccountAccess.class, RestSecurityExceptionHandler.class, JwtService.class,
            GlobalExceptionHandler.class, OpenApiConfig.class})
    static class AnalyticsTestApplication { }

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        String url = System.getProperty("m53.mysql.url", "");
        if (!url.equals("jdbc:mysql://127.0.0.1:3308/corporate_gifting_m53_24110173")) {
            throw new IllegalStateException("Refusing any database except the dedicated M5.3 test instance/schema");
        }
        registry.add("spring.datasource.url", () -> url);
    }

    @Autowired TestRestTemplate http;
    @Autowired EntityManager em;
    @Autowired PlatformTransactionManager transactionManager;
    @Autowired JwtService jwt;
    @Autowired ObjectMapper json;
    @Autowired NhatKyHanhViRepository events;
    @Autowired BehaviorAnalyticsService analytics;
    private Long productId;
    private Long orderId;
    private Long unpaidId;
    private Long userId;
    private String token;

    @BeforeEach
    void fixture() {
        new TransactionTemplate(transactionManager).executeWithoutResult(tx -> {
            // This is the guarded, throwaway schema above, never the project's database.
            for (String table : List.of("nhat_ky_hanh_vi", "thanh_toan", "don_hang", "hop_qua", "danh_muc", "nguoi_dung")) {
                em.createNativeQuery("delete from " + table).executeUpdate();
            }
            NguoiDung user = new NguoiDung();
            user.setEmail("m53-test@example.invalid"); user.setHoTen("Khách kiểm thử M5.3");
            user.setMatKhauBam("not-a-login-fixture"); em.persist(user); userId = user.getMaNguoiDung();
            token = jwt.generateAccessToken(user);
            DanhMuc category = new DanhMuc(); category.setTenDanhMuc("Kiểm thử"); category.setDuongDanSlug("m53-test");
            em.persist(category);
            HopQua product = new HopQua(); product.setDanhMuc(category); product.setMaSku("M53-TEST");
            product.setTenHopQua("Hộp kiểm thử"); product.setDuongDanSlug("m53-hop");
            product.setGiaCoBan(new BigDecimal("100000")); product.setTonKho(100); em.persist(product);
            productId = product.getMaHopQua();
            DonHang paid = order(user, "M53-PAID", TrangThaiDon.PAID); em.persist(paid); orderId = paid.getMaDonHang();
            DonHang unpaid = order(user, "M53-PENDING", TrangThaiDon.PENDING); em.persist(unpaid); unpaidId = unpaid.getMaDonHang();
            ThanhToan payment = new ThanhToan(); payment.setDonHang(paid); payment.setMaGiaoDich("M53-SIMULATED");
            payment.setSoTien(paid.getTongThanhToan()); payment.setTrangThai("PAID");
            payment.setChuKyHmacHopLe(true); // Explicit synthetic fixture, NOT a real PayOS verification.
            payment.setThoiDiemThanhToan(LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh")).minusMinutes(1));
            payment.setDuLieuPhanHoi("{\"synthetic\":true,\"providerContacted\":false}"); em.persist(payment);
        });
    }

    private DonHang order(NguoiDung user, String code, TrangThaiDon status) {
        DonHang order = new DonHang(); order.setNguoiDung(user); order.setSoDonHang(code); order.setTrangThai(status);
        order.setTamTinh(new BigDecimal("100000")); order.setTongThanhToan(new BigDecimal("100000"));
        return order;
    }

    private Map<String, Object> body(String session, String type, Long id) {
        Map<String, Object> body = new HashMap<>();
        body.put("maPhien", session); body.put("loaiSuKien", type); body.put("duongDanTrang", "/checkout?token=secret");
        if (id != null) body.put("maDoiTuong", id);
        return body;
    }

    private ResponseEntity<JsonNode> post(Map<String, Object> body, String bearer) {
        HttpHeaders headers = new HttpHeaders(); headers.setContentType(MediaType.APPLICATION_JSON);
        if (bearer != null) headers.setBearerAuth(bearer);
        return http.postForEntity("/api/v1/events/track", new HttpEntity<>(body, headers), JsonNode.class);
    }

    @Test
    void realHttpFunnelPersistsFirstTouchAndAggregatesOnlyVerifiedPurchases() {
        JsonNode spec = http.getForObject("/v3/api-docs", JsonNode.class);
        assertNotNull(spec);
        JsonNode security = spec.path("paths").path("/api/v1/events/track").path("post").path("security");
        assertTrue(StreamSupport.stream(security.spliterator(), false).anyMatch(item -> item.has("BearerAuth")));
        assertTrue(StreamSupport.stream(security.spliterator(), false).anyMatch(JsonNode::isEmpty));
        String session = UUID.randomUUID().toString();
        Map<String, Object> first = body(session, "page_view", null);
        first.put("utmSource", " Facebook "); first.put("utmMedium", "social"); first.put("utmCampaign", "tet_2026");
        first.put("loaiThietBi", "mobile");
        assertEquals(HttpStatus.CREATED, post(first, null).getStatusCode());
        for (String type : List.of("product_view", "add_to_cart", "begin_checkout")) {
            assertEquals(HttpStatus.CREATED, post(body(session, type,
                    type.equals("begin_checkout") ? null : productId), token).getStatusCode());
        }
        assertEquals(HttpStatus.UNAUTHORIZED, post(body(session, "purchase", orderId), null).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, post(body(session, "purchase", unpaidId), token).getStatusCode());
        assertEquals(HttpStatus.CREATED, post(body(session, "purchase", orderId), token).getStatusCode());
        assertEquals(HttpStatus.CREATED, post(body(session, "purchase", orderId), token).getStatusCode());
        assertEquals(5, events.count());
        List<NhatKyHanhVi> stored = events.findAll(Sort.by("maLog"));
        assertTrue(stored.stream().allMatch(e -> "facebook".equals(e.getUtmSource())
                && "tet_2026".equals(e.getUtmCampaign()) && "mobile".equals(e.getLoaiThietBi())
                && e.getIpBam().length() == 64 && !e.getDuongDanTrang().contains("secret")));
        assertNull(stored.getFirst().getNguoiDung());
        assertEquals(userId, stored.getLast().getNguoiDung().getMaNguoiDung());
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        BehaviorSummary summary = analytics.summarize(now.minusDays(1), now.plusMinutes(1));
        assertEquals(List.of(1L, 1L, 1L, 1L, 1L), summary.funnel().stream().map(BehaviorSummary.FunnelStep::sessions).toList());
        assertEquals(0, summary.editorSessions());
        assertEquals(1, summary.attribution().getFirst().orders());
        assertEquals(0, summary.invalidPurchaseEvents());
        assertEquals(new BigDecimal("100000.00"), summary.attribution().getFirst().paymentValue());
        LocalDateTime purchaseTime = stored.getLast().getThoiDiem();
        assertEquals(4, analytics.summarize(now.minusDays(1), purchaseTime).eventCount());
        assertEquals(1, analytics.summarize(purchaseTime, purchaseTime.plusSeconds(1)).eventCount());
        assertTrue(analytics.summarize(now.plusDays(1), now.plusDays(2)).attribution().isEmpty());
    }

    @Test
    void concurrentPurchaseRetriesAcrossSessionsInsertOnlyOneDatabaseRow() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(4);
        CountDownLatch start = new CountDownLatch(1);
        try {
            List<Future<HttpStatusCode>> results = new ArrayList<>();
            for (int i = 0; i < 4; i++) {
                results.add(pool.submit(() -> {
                    start.await();
                    return post(body(UUID.randomUUID().toString(), "purchase", orderId), token).getStatusCode();
                }));
            }
            start.countDown();
            for (Future<HttpStatusCode> result : results) assertEquals(HttpStatus.CREATED, result.get(30, TimeUnit.SECONDS));
            assertEquals(1, events.count());
        } finally { pool.shutdownNow(); }
    }

    @Test
    void unverifiedOrWrongAmountOrCancelledPaymentCannotBecomePurchase() {
        for (int scenario = 0; scenario < 4; scenario++) {
            int selected = scenario;
            new TransactionTemplate(transactionManager).executeWithoutResult(tx -> {
                ThanhToan payment = em.createQuery("select t from ThanhToan t", ThanhToan.class).getSingleResult();
                payment.setChuKyHmacHopLe(selected != 0);
                payment.setSoTien(selected == 1 ? BigDecimal.ONE : new BigDecimal("100000"));
                payment.setDonViTienTe(selected == 3 ? "USD" : "VND");
                payment.getDonHang().setTrangThai(selected == 2 ? TrangThaiDon.CANCELLED : TrangThaiDon.PAID);
            });
            assertEquals(HttpStatus.BAD_REQUEST, post(body(UUID.randomUUID().toString(), "purchase", orderId), token).getStatusCode());
            assertEquals(0, events.count());
        }
    }

    @Test
    void concurrentFirstEventsKeepOneAttributionWithinTheSession() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(4);
        CountDownLatch start = new CountDownLatch(1);
        String session = UUID.randomUUID().toString();
        try {
            List<Future<HttpStatusCode>> responses = new ArrayList<>();
            for (String source : List.of("facebook", "google", "email", "direct")) {
                responses.add(pool.submit(() -> {
                    Map<String, Object> request = body(session, "page_view", null);
                    request.put("utmSource", source);
                    start.await();
                    return post(request, null).getStatusCode();
                }));
            }
            start.countDown();
            for (Future<HttpStatusCode> response : responses) assertEquals(HttpStatus.CREATED, response.get(30, TimeUnit.SECONDS));
            List<NhatKyHanhVi> stored = events.findAll(Sort.by("maLog"));
            assertEquals(4, stored.size());
            String firstSource = stored.getFirst().getUtmSource();
            assertTrue(stored.stream().allMatch(row -> firstSource.equals(row.getUtmSource())));
        } finally { pool.shutdownNow(); }
    }

    @Test
    void existingM13DatasetProducesExpectedFunnelAnd415AttributedOrders() throws Exception {
        JsonNode tables = json.readTree(Path.of("../../data/exports/m1-3-2026/fixture/dataset.json").toFile()).get("tables");
        new TransactionTemplate(transactionManager).executeWithoutResult(tx -> {
            for (String table : List.of("nhat_ky_hanh_vi", "thanh_toan", "don_hang", "hop_qua", "danh_muc", "nguoi_dung")) {
                em.createNativeQuery("delete from " + table).executeUpdate();
            }
            em.unwrap(Session.class).doWork(connection -> {
                // Read-only reuse of the committed synthetic dataset. Only tables needed by analytics
                // are loaded; coupon/campaign parents preserve existing foreign keys on orders.
                for (String table : List.of("nguoi_dung", "chien_dich_mua", "ma_giam_gia", "don_hang", "thanh_toan", "nhat_ky_hanh_vi")) {
                    JsonNode rows = tables.get(table);
                    List<String> columns = new ArrayList<>(); rows.get(0).fieldNames().forEachRemaining(columns::add);
                    String sql = "insert into " + table + " (" + String.join(",", columns) + ") values ("
                            + String.join(",", Collections.nCopies(columns.size(), "?")) + ")";
                    try (PreparedStatement statement = connection.prepareStatement(sql)) {
                        for (JsonNode row : rows) {
                            for (int c = 0; c < columns.size(); c++) {
                                JsonNode value = row.get(columns.get(c));
                                Object parameter = value.isNull() ? null : value.isBoolean() ? value.booleanValue()
                                        : value.isIntegralNumber() ? value.longValue()
                                        : value.isContainerNode() ? value.toString() : value.asText();
                                statement.setObject(c + 1, parameter);
                            }
                            statement.addBatch();
                        }
                        statement.executeBatch();
                    }
                }
            });
        });
        BehaviorSummary summary = analytics.summarize(LocalDateTime.of(2026, 1, 1, 0, 0), LocalDateTime.of(2027, 1, 1, 0, 0));
        assertEquals(6000, summary.eventCount());
        assertEquals(2000, summary.sessionCount());
        assertEquals(List.of(2000L, 1600L, 650L, 535L, 415L), summary.funnel().stream().map(BehaviorSummary.FunnelStep::sessions).toList());
        assertEquals(800, summary.editorSessions());
        assertEquals(415, summary.attribution().stream().mapToLong(BehaviorSummary.Attribution::orders).sum());
        assertEquals(0, summary.invalidPurchaseEvents());
        assertEquals(0, summary.duplicatePurchaseEvents());
    }
}
