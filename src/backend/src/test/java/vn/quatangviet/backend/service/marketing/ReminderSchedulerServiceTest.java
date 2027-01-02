package vn.quatangviet.backend.service.marketing;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.quatangviet.backend.model.dto.order.CartItemAddRequest;
import vn.quatangviet.backend.model.dto.order.CartItemUpdateRequest;
import vn.quatangviet.backend.model.dto.order.OrderCreateRequest;
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.SuKienDaLuu;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.marketing.SuKienDaLuuRepository;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.order.CartService;
import vn.quatangviet.backend.service.order.OrderService;
import vn.quatangviet.backend.service.payment.PaymentGateway;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SpringBootTest
@ActiveProfiles("test")
@MockitoBean(types = {MediaUploadService.class, PaymentGateway.class})
class ReminderSchedulerServiceTest {

    @Autowired private ReminderSchedulerService scheduler;
    @Autowired private ReminderSender sender;
    @Autowired private SuKienDaLuuRepository events;
    @Autowired private NguoiDungRepository users;
    @Autowired private HopQuaRepository products;
    @Autowired private DanhMucRepository categories;
    @Autowired private CartService cart;
    @Autowired private OrderService orders;
    @Autowired private JdbcTemplate db;
    @MockitoBean private BrevoEmailService mail;

    private final LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"));
    private final NguoiDung user = new NguoiDung();
    private Long owner;

    @BeforeEach
    void prepare() {
        user.setEmail(UUID.randomUUID() + "@example.com");
        user.setHoTen("An & Bình");
        user.setMatKhauBam("test");
        owner = users.save(user).getMaNguoiDung();
        when(mail.sendHtmlEmail(eq(user.getEmail()), anyString(), anyString(), anyString())).thenReturn(true);
    }

    @Test
    void januaryEventIsNotRepeatedAfterNewYear() {
        Long id = event(LocalDate.of(2020, 1, 4));
        assertThat(sender.sendEvent(id, LocalDate.of(2026, 12, 20))).isFalse();
        assertThat(sender.sendEvent(id, LocalDate.of(2026, 12, 21))).isTrue();
        assertThat(events.findById(id).orElseThrow().getNamNhacGanNhat()).isEqualTo(2027);
        assertThat(sender.sendEvent(id, LocalDate.of(2027, 1, 1))).isFalse();
        verify(mail).sendHtmlEmail(eq(user.getEmail()), anyString(), contains("Kỷ niệm"),
                argThat(html -> html.contains("04/01/2027") && html.contains("An &amp; Bình")
                        && html.contains("https://quatangviet.tech/products?utm_source=email&amp;utm_medium=reminder&amp;utm_campaign=event_reminder")));
        assertThat(sender.sendEvent(id, LocalDate.of(2028, 1, 4))).isTrue();
    }

    @Test
    void leapDayReturnsToFebruary29AndFailedMailCanRetry() {
        Long id = event(LocalDate.of(2024, 2, 29));
        when(mail.sendHtmlEmail(anyString(), anyString(), anyString(), anyString())).thenReturn(false, true);
        assertThat(sender.sendEvent(id, LocalDate.of(2025, 2, 28))).isFalse();
        assertThat(events.findById(id).orElseThrow().getNamNhacGanNhat()).isNull();
        assertThat(sender.sendEvent(id, LocalDate.of(2025, 2, 28))).isTrue();
        assertThat(sender.sendEvent(id, LocalDate.of(2028, 2, 29))).isTrue();
        verify(mail, times(2)).sendHtmlEmail(anyString(), anyString(), anyString(), contains("28/02/2025"));
        verify(mail).sendHtmlEmail(anyString(), anyString(), anyString(), contains("29/02/2028"));
    }

    @Test
    void futureEventCannotBeSentBeforeItsFirstYear() {
        Long id = event(LocalDate.of(2029, 1, 2));
        assertThat(sender.sendEvent(id, LocalDate.of(2027, 1, 2))).isFalse();
        events.deleteById(id);
        assertThat(sender.sendEvent(id, LocalDate.of(2029, 1, 2))).isFalse();
        verifyNoInteractions(mail);
    }

    @Test
    void newLineAndLaterQuantityChangeRestartTheWholeCartDelay() {
        Long first = addGift(2);
        ageCart();
        Long second = addGift(3);
        assertThat(sender.sendCart(owner, now.minusHours(24))).isFalse();
        ageCart();
        when(mail.sendHtmlEmail(anyString(), anyString(), anyString(), anyString())).thenReturn(false, true);
        assertThat(sender.sendCart(owner, now.minusHours(24))).isFalse();
        assertThat(sender.sendCart(owner, now.minusHours(24))).isTrue();
        assertThat(sender.sendCart(owner, now.minusHours(24))).isFalse();
        verify(mail, times(2)).sendHtmlEmail(eq(user.getEmail()), anyString(), contains("Giỏ hàng"),
                argThat(html -> html.contains("5 hộp quà") && html.contains("utm_campaign=abandoned_cart")));
        cart.updateItem(owner, first, new CartItemUpdateRequest(4));
        assertThat(sender.sendCart(owner, now.minusHours(24))).isFalse();
        ageCart();
        assertThat(sender.sendCart(owner, now.minusHours(24))).isTrue();
        cart.deleteItem(owner, second);
        assertThat(sender.sendCart(owner, now.minusHours(24))).isFalse();
        ageCart();
        assertThat(sender.sendCart(owner, now.minusHours(24))).isTrue();
    }

    @Test
    void cartIsEligibleAtExactlyTwentyFourHoursAndNotBefore() {
        addGift(1);
        var cutoff = now.minusHours(24).withNano(0);
        db.update("update muc_gio_hang set ngay_cap_nhat = ? where ma_nguoi_dung = ?", cutoff, owner);
        assertThat(sender.sendCart(owner, cutoff.minusSeconds(1))).isFalse();
        assertThat(sender.sendCart(owner, cutoff)).isTrue();
        assertThat(sender.sendCart(owner, cutoff.plusDays(1))).isFalse();
        verify(mail).sendHtmlEmail(eq(user.getEmail()), anyString(), anyString(),
                contains("https://quatangviet.tech/cart?utm_source=email&amp;utm_medium=reminder&amp;utm_campaign=abandoned_cart"));
    }

    @Test
    void checkoutBeforeDeliverySkipsPreviouslySelectedCart() {
        addGift(1);
        ageCart();
        var point = new OrderShipmentRequest("Anh Nam", "0901234567", "123 Lê Lợi", null, null,
                "TP.HCM", new BigDecimal("10.77"), new BigDecimal("106.70"), 1, null);
        orders.createOrder(owner, new OrderCreateRequest(List.of(point), null, false, null, null, null,
                new BigDecimal("254800")));
        assertThat(sender.sendCart(owner, now.minusHours(24))).isFalse();
        verifyNoInteractions(mail);
    }

    @Test
    void concurrentRunsSendEachReminderOnce() throws Exception {
        event(now.toLocalDate().plusDays(1));
        addGift(1);
        ageCart();
        var start = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var other = pool.submit(() -> {
                start.await(10, TimeUnit.SECONDS);
                return scheduler.runAllNow();
            });
            start.await(10, TimeUnit.SECONDS);
            scheduler.runAllNow();
            other.get(20, TimeUnit.SECONDS);
        }
        verify(mail).sendHtmlEmail(eq(user.getEmail()), anyString(), contains("Kỷ niệm"), anyString());
        verify(mail).sendHtmlEmail(eq(user.getEmail()), anyString(), contains("Giỏ hàng"), anyString());
    }

    private Long event(LocalDate date) {
        var event = new SuKienDaLuu();
        event.setNguoiDung(user);
        event.setTenSuKien("Kỷ niệm");
        event.setNgayDienRa(date);
        return events.save(event).getMaSuKien();
    }

    private Long addGift(int quantity) {
        String sku = UUID.randomUUID().toString().substring(0, 12);
        var category = new DanhMuc();
        category.setTenDanhMuc("Quà");
        category.setDuongDanSlug(sku);
        var gift = new HopQua();
        gift.setDanhMuc(categories.save(category));
        gift.setMaSku(sku);
        gift.setDuongDanSlug(sku);
        gift.setTenHopQua("Hộp quà");
        gift.setGiaCoBan(new BigDecimal("200000"));
        gift.setTonKho(10);
        Long id = products.save(gift).getMaHopQua();
        return cart.addItem(owner, new CartItemAddRequest(id, null, quantity)).maMucGioHang();
    }

    private void ageCart() {
        db.update("update muc_gio_hang set ngay_cap_nhat = ? where ma_nguoi_dung = ?", now.minusHours(25), owner);
    }
}
