package vn.quatangviet.backend.service.premium;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.order.CartItemAddRequest;
import vn.quatangviet.backend.model.dto.order.OrderCreateRequest;
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.dto.payment.PayOsCreateResponse;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.model.entity.MauThiep;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.MauThiepRepository;
import vn.quatangviet.backend.repository.design.ThietKeCaNhanRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.service.design.GreetingQrService;
import vn.quatangviet.backend.service.design.GreetingService;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.order.CartService;
import vn.quatangviet.backend.service.order.OrderQueryService;
import vn.quatangviet.backend.service.order.OrderService;
import vn.quatangviet.backend.service.payment.PaymentGateway;
import vn.quatangviet.backend.service.payment.PaymentService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static vn.quatangviet.backend.support.DatabaseAssertions.assertCheckViolation;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SpringBootTest
@ActiveProfiles("test")
@MockitoBean(types = MediaUploadService.class)
class PremiumIntegrationTest {

    @Autowired private PremiumPaymentService purchases;
    @Autowired private PremiumService premium;
    @Autowired private PremiumReminder reminder;
    @Autowired private PaymentService payments;
    @Autowired private CartService cart;
    @Autowired private OrderService orders;
    @Autowired private OrderQueryService queries;
    @Autowired private DonHangRepository orderRecords;
    @Autowired private GreetingQrService qrCodes;
    @Autowired private GreetingService greetings;
    @Autowired private NguoiDungRepository users;
    @Autowired private DanhMucRepository categories;
    @Autowired private HopQuaRepository products;
    @Autowired private MauThiepRepository templates;
    @Autowired private ThietKeCaNhanRepository designs;
    @Autowired private JdbcTemplate sql;
    @Autowired private ObjectMapper json;
    @MockitoBean private PaymentGateway gateway;
    @MockitoBean private BrevoEmailService mail;

    private Long owner;
    private NguoiDung user;

    @BeforeEach
    void prepare() {
        user = new NguoiDung();
        user.setHoTen("Khách hàng");
        user.setEmail(UUID.randomUUID() + "@example.com");
        user.setMatKhauBam("test");
        owner = users.save(user).getMaNguoiDung();
        when(gateway.createPayment(anyLong(), any(), anyString(), any())).thenAnswer(invocation ->
                new PayOsCreateResponse("https://example.com/pay", "qr", invocation.getArgument(0).toString(),
                        invocation.getArgument(1)));
    }

    @Test
    void databaseChecksAmountAndPeriodAndDefaultsReminderToFalse() {
        String insert = """
                insert into giao_dich_premium (ma_nguoi_dung, so_tien, ngay_tao, han_thanh_toan)
                values (?, ?, ?, ?)
                """;
        var now = LocalDateTime.now().withNano(0);
        var deadline = now.plusMinutes(30);
        assertCheckViolation("chk_premium_so_tien", () -> sql.update(insert, owner, 0, now, deadline));
        assertThat(sql.update(insert, owner, 99000, now, deadline)).isOne();
        assertThat(sql.queryForObject("select da_nhac from giao_dich_premium where ma_nguoi_dung=?",
                Boolean.class, owner)).isFalse();
        String update = """
                update giao_dich_premium set thanh_toan_luc=?, bat_dau_luc=?, het_han_luc=? where ma_nguoi_dung=?
                """;
        var end = now.plusDays(30);
        assertCheckViolation("chk_premium_thoi_han", () -> sql.update(update, now, null, end, owner));
        assertCheckViolation("chk_premium_thoi_han", () -> sql.update(update, now, now.minusSeconds(1), end, owner));
        assertCheckViolation("chk_premium_thoi_han", () -> sql.update(update, now, now, now, owner));
        assertThat(sql.update(update, now, now, end, owner)).isOne();
    }

    @Test
    void repeatedCheckoutReusesLinkAndOnlySignedCorrectPaymentActivates() {
        var code = checkout();
        assertThat(checkout()).isEqualTo(code);
        verify(gateway).createPayment(eq(Long.parseLong(code)), eq(new BigDecimal("99000.00")), anyString(), any());
        var event = json.createObjectNode().put("code", "00").put("success", true).put("signature", "test");
        var data = event.putObject("data").put("orderCode", code).put("currency", "VND")
                .put("code", "00").put("amount", 1);
        var unsigned = assertThrows(AppException.class, () -> payments.handlePayOsWebhookPayload(event, "127.0.0.1"));
        assertThat(unsigned.getErrorCode()).isEqualTo(ErrorCode.INVALID_PAYMENT_SIGNATURE);
        when(gateway.verifyPayOsV2Signature(any(), eq("test"))).thenReturn(true);
        var wrong = assertThrows(AppException.class, () -> payments.handlePayOsWebhookPayload(event, "127.0.0.1"));
        assertThat(wrong.getErrorCode()).isEqualTo(ErrorCode.PAYMENT_AMOUNT_MISMATCH);
        data.put("amount", 99000).put("code", "01");
        payments.handlePayOsWebhookPayload(event, "127.0.0.1");
        assertThat(premium.isActive(owner)).isFalse();
        data.put("code", "00");
        payments.handlePayOsWebhookPayload(event, "127.0.0.1");
        var end = premium.status(owner).hetHanLuc();
        assertThat(end).isBetween(PremiumPlan.now().plusDays(30).minusMinutes(1), PremiumPlan.now().plusDays(30));
        payments.handlePayOsWebhookPayload(event, "127.0.0.1");
        assertThat(premium.status(owner).hetHanLuc()).isEqualTo(end);
        purchases.confirm(checkout(), PremiumPlan.PRICE, true);
        assertThat(premium.status(owner).hetHanLuc()).isEqualTo(end.plusDays(30));
    }

    @Test
    void expiredLinkCannotBeReusedAndDelayedConfirmationStillCreditsOnce() {
        var code = checkout();
        sql.update("update giao_dich_premium set han_thanh_toan=? where ma_nguoi_dung=?",
                PremiumPlan.now().minusMinutes(1), owner);
        assertThat(checkout()).isNotEqualTo(code);
        assertThat(premium.isActive(owner)).isFalse();
        purchases.confirm(code, PremiumPlan.PRICE, true);
        var expiry = premium.status(owner).hetHanLuc();
        purchases.confirm(code, PremiumPlan.PRICE, true);
        assertThat(premium.status(owner).hetHanLuc()).isEqualTo(expiry);
        assertThat(sql.queryForObject("select count(*) from nhat_ky_an_toan where ma_nguoi_dung=? "
                + "and loai_canh_bao='PREMIUM_LATE_CONFIRMATION'", Integer.class, owner)).isOne();
    }

    @Test
    void concurrentWebhooksCreditOnePeriod() throws Exception {
        var code = checkout();
        var barrier = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> {
                barrier.await(5, TimeUnit.SECONDS);
                return purchases.confirm(code, PremiumPlan.PRICE, true);
            });
            barrier.await(5, TimeUnit.SECONDS);
            purchases.confirm(code, PremiumPlan.PRICE, true);
            assertThat(first.get(10, TimeUnit.SECONDS).trangThai()).isEqualTo("paid");
        }
        assertThat(premium.status(owner).hetHanLuc()).isBetween(
                PremiumPlan.now().plusDays(30).minusMinutes(1), PremiumPlan.now().plusDays(30));
    }

    @Test
    void simultaneousCheckoutsShareOnePaymentAndOneLink() throws Exception {
        var barrier = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return checkout();
            });
            barrier.await(10, TimeUnit.SECONDS);
            assertThat(checkout()).isEqualTo(first.get(20, TimeUnit.SECONDS));
        }
        verify(gateway).createPayment(anyLong(), any(), anyString(), any());
        assertThat(premium.isActive(owner)).isFalse();
    }

    @Test
    void twoDistinctConfirmationsExtendAnActivePlanBySixtyDays() throws Exception {
        purchases.confirm(checkout(), PremiumPlan.PRICE, true);
        var originalEnd = premium.status(owner).hetHanLuc();
        var delayed = checkout();
        sql.update("update giao_dich_premium set han_thanh_toan=? where ma_nguoi_dung=? and thanh_toan_luc is null",
                PremiumPlan.now().minusMinutes(1), owner);
        var renewal = checkout();
        assertThat(renewal).isNotEqualTo(delayed);
        var barrier = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> {
                barrier.await(10, TimeUnit.SECONDS);
                return purchases.confirm(delayed, PremiumPlan.PRICE, true);
            });
            barrier.await(10, TimeUnit.SECONDS);
            purchases.confirm(renewal, PremiumPlan.PRICE, true);
            assertThat(first.get(20, TimeUnit.SECONDS).trangThai()).isEqualTo("paid");
        }
        assertThat(premium.status(owner).hetHanLuc()).isEqualTo(originalEnd.plusDays(60));
        purchases.confirm(delayed, PremiumPlan.PRICE, true);
        purchases.confirm(renewal, PremiumPlan.PRICE, true);
        assertThat(premium.status(owner).hetHanLuc()).isEqualTo(originalEnd.plusDays(60));
    }

    @Test
    void anotherAccountCannotOpenReservedCheckout() {
        var other = new NguoiDung();
        other.setHoTen("Khách khác");
        other.setEmail(UUID.randomUUID() + "@example.com");
        other.setMatKhauBam("test");
        Long otherId = users.save(other).getMaNguoiDung();
        Long id = purchases.reserve(owner);
        var denied = assertThrows(AppException.class, () -> purchases.checkout(otherId, id));
        assertThat(denied.getErrorCode()).isEqualTo(ErrorCode.FORBIDDEN);
        verifyNoInteractions(gateway);
    }

    @Test
    void reminderRetriesFailureAndSkipsRenewedPeriod() {
        purchases.confirm(checkout(), PremiumPlan.PRICE, true);
        moveExpiry(PremiumPlan.now().plusDays(2));
        when(mail.sendHtmlEmail(eq(user.getEmail()), any(), any(), any())).thenReturn(false, true);
        reminder.remind();
        reminder.remind();
        reminder.remind();
        verify(mail, times(2)).sendHtmlEmail(eq(user.getEmail()), any(), any(),
                contains("https://quatangviet.tech/account/premium?utm_source=email&amp;utm_medium=reminder&amp;utm_campaign=premium_renewal"));
        sql.update("update giao_dich_premium set da_nhac=false where ma_nguoi_dung=?", owner);
        purchases.confirm(checkout(), PremiumPlan.PRICE, true);
        reminder.remind();
        verifyNoMoreInteractions(mail);
    }

    @Test
    void favoriteLimitIsFiftyAndExpiryPreservesAllDesigns() {
        purchases.confirm(checkout(), PremiumPlan.PRICE, true);
        var gift = createGift();
        var template = new MauThiep();
        template.setTenMauThiep("Thiệp");
        template.setDipLe("Tết");
        templates.save(template);
        for (int i = 0; i < 50; i++) {
            premium.favorite(owner, design(gift, template), true);
        }
        var before = premium.status(owner).maThietKeYeuThich();
        assertThat(before).hasSize(50);
        Long extra = design(gift, template);
        assertThat(assertThrows(AppException.class, () -> premium.favorite(owner, extra, true)).getErrorCode())
                .isEqualTo(ErrorCode.FAVORITE_LIMIT_REACHED);
        moveExpiry(PremiumPlan.now().minusSeconds(1));
        assertThat(premium.status(owner).maThietKeYeuThich()).containsExactlyInAnyOrderElementsOf(before);
        assertThat(premium.favorite(owner, before.get(0), false).maThietKeYeuThich()).hasSize(49);
        assertThat(assertThrows(AppException.class, () -> premium.favorite(owner, extra, true)).getErrorCode())
                .isEqualTo(ErrorCode.FAVORITE_LIMIT_REACHED);
        purchases.confirm(checkout(), PremiumPlan.PRICE, true);
        assertThat(premium.favorite(owner, extra, true).maThietKeYeuThich()).hasSize(50);
    }

    @Test
    void expiryAfterCartPreviewRecalculatesFeesBeforeOrderCreation() {
        purchases.confirm(checkout(), PremiumPlan.PRICE, true);
        var gift = createGift();
        var template = new MauThiep();
        template.setTenMauThiep("Thiệp");
        template.setDipLe("Tết");
        templates.save(template);
        cart.addItem(owner, new CartItemAddRequest(gift.getMaHopQua(), design(gift, template), 2));
        assertThat(cart.getCart(owner).tongPhuPhiPremium()).isZero();
        moveExpiry(PremiumPlan.now().minusSeconds(1));
        var shipment = new OrderShipmentRequest("Anh Nam", "0901234567", "123 Lê Lợi", null, null,
                "TP.HCM", new BigDecimal("10.77"), new BigDecimal("106.70"), 2, null);
        var stale = new OrderCreateRequest(List.of(shipment), null, false, null, null, null, new BigDecimal("459800"));
        var error = assertThrows(AppException.class, () -> orders.createOrder(owner, stale));
        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.ORDER_TOTAL_CHANGED);
        assertThat(cart.getCart(owner).tongSoLuong()).isEqualTo(2);
        var order = orders.createOrder(owner, new OrderCreateRequest(List.of(shipment), null, false, null, null, null,
                new BigDecimal("499800")));
        var detail = queries.getOrderDetail(owner, order.soDonHang());
        assertThat(detail.tongPhuPhiPremium()).isEqualByComparingTo("40000");
        assertThat(order.tongThanhToan()).isEqualByComparingTo(detail.tongPhiShip().add(new BigDecimal("440000")));
    }

    @Test
    void expirationKeepsFavoritesAndOrderButRepricesNewCart() {
        var gift = createGift();
        var template = new MauThiep();
        template.setTenMauThiep("Thiệp");
        template.setDipLe("Tết");
        templates.save(template);
        for (int i = 0; i < 5; i++) {
            premium.favorite(owner, design(gift, template), true);
        }
        Long extra = design(gift, template);
        var full = assertThrows(AppException.class, () -> premium.favorite(owner, extra, true));
        assertThat(full.getErrorCode()).isEqualTo(ErrorCode.FAVORITE_LIMIT_REACHED);
        var item = new CartItemAddRequest(gift.getMaHopQua(), extra, 2);
        cart.addItem(owner, item);
        assertThat(cart.getCart(owner).tongPhuPhiPremium()).isEqualByComparingTo("40000");
        purchases.confirm(checkout(), PremiumPlan.PRICE, true);
        assertThat(premium.favorite(owner, extra, true).maThietKeYeuThich()).hasSize(6);
        assertThat(cart.getCart(owner).tongPhuPhiPremium()).isZero();
        var qr = new MaQrLoiChuc();
        qr.setThietKeCaNhan(designs.findById(extra).orElseThrow());
        qr.setLoiChuc("Chúc mừng");
        qr.setDaKichHoat(true);
        var greeting = qrCodes.createForDesign(qr);
        var shipment = new OrderShipmentRequest("Anh Nam", "0901234567", "123 Lê Lợi", null, null,
                "TP.HCM", new BigDecimal("10.77"), new BigDecimal("106.70"), 2, null);
        var order = orders.createOrder(owner, new OrderCreateRequest(List.of(shipment), null, false, null, null, null,
                new BigDecimal("459800")));
        var paid = orderRecords.findById(order.maDonHang()).orElseThrow();
        paid.setTrangThai(TrangThaiDon.PAID);
        orderRecords.save(paid);
        moveExpiry(PremiumPlan.now().minusSeconds(1));
        var status = premium.status(owner);
        assertThat(status.conHieuLuc()).isFalse();
        assertThat(status.gioiHanYeuThich()).isEqualTo(5);
        assertThat(status.maThietKeYeuThich()).hasSize(6);
        assertThat(premium.favorite(owner, extra, false).maThietKeYeuThich()).hasSize(5);
        assertThat(designs.existsById(extra)).isTrue();
        cart.addItem(owner, item);
        assertThat(cart.getCart(owner).tongPhuPhiPremium()).isEqualByComparingTo("40000");
        assertThat(queries.getOrderDetail(owner, order.soDonHang()).tongPhuPhiPremium()).isZero();
        assertThat(greetings.getGreeting(greeting.maQrDuyNhat()).loiChuc()).isEqualTo("Chúc mừng");
        purchases.confirm(checkout(), PremiumPlan.PRICE, true);
        assertThat(premium.status(owner).hetHanLuc()).isAfter(PremiumPlan.now().plusDays(30).minusSeconds(1));
    }

    private String checkout() {
        return purchases.checkout(owner, purchases.reserve(owner)).maGiaoDich();
    }

    private void moveExpiry(LocalDateTime expiry) {
        sql.update("update giao_dich_premium set thanh_toan_luc=?, bat_dau_luc=?, het_han_luc=? where ma_nguoi_dung=?",
                expiry.minusDays(30), expiry.minusDays(30), expiry, owner);
    }

    private HopQua createGift() {
        String code = UUID.randomUUID().toString().substring(0, 12);
        var category = new DanhMuc();
        category.setTenDanhMuc("Quà Tết");
        category.setDuongDanSlug(code);
        var gift = new HopQua();
        gift.setDanhMuc(categories.save(category));
        gift.setMaSku(code);
        gift.setDuongDanSlug(code);
        gift.setTenHopQua("Hộp quà Tết");
        gift.setGiaCoBan(new BigDecimal("200000"));
        gift.setTonKho(100);
        return products.save(gift);
    }

    private Long design(HopQua gift, MauThiep template) {
        var design = new ThietKeCaNhan();
        design.setNguoiDung(user);
        design.setHopQua(gift);
        design.setMauThiep(template);
        design.setDuLieuCanvas("{}");
        design.setDungGoiPremium(true);
        return designs.save(design).getMaThietKe();
    }
}
