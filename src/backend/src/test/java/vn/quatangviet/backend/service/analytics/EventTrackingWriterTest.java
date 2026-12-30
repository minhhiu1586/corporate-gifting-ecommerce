package vn.quatangviet.backend.service.analytics;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.model.dto.analytics.EventTrackRequest;
import vn.quatangviet.backend.model.dto.analytics.VerifiedPurchase;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.NhatKyHanhVi;
import vn.quatangviet.backend.repository.analytics.NhatKyHanhViRepository;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class EventTrackingWriterTest {
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-29T10:00:00Z"), ZoneId.of("Asia/Ho_Chi_Minh"));
    private final LocalDateTime now = LocalDateTime.now(clock);
    private NhatKyHanhViRepository events;
    private NguoiDungRepository users;
    private HopQuaRepository products;
    private EventTrackingWriter writer;
    private NguoiDung user;

    @BeforeEach
    void setup() {
        events = mock(NhatKyHanhViRepository.class);
        users = mock(NguoiDungRepository.class);
        products = mock(HopQuaRepository.class);
        writer = new EventTrackingWriter(events, users, products, clock);
        user = new NguoiDung(); user.setMaNguoiDung(7L);
        when(users.findById(7L)).thenReturn(Optional.of(user));
        when(products.existsById(3L)).thenReturn(true);
    }

    private EventTrackRequest request(String type, Long id) {
        return new EventTrackRequest("session-123", type, "/products/qua?token=secret#private", id,
                null, null, null, null);
    }

    private NhatKyHanhVi saved() {
        ArgumentCaptor<NhatKyHanhVi> capture = ArgumentCaptor.forClass(NhatKyHanhVi.class);
        verify(events).saveAndFlush(capture.capture());
        return capture.getValue();
    }

    @Test
    void guestUsesServerTimeDirectSourceAndPathWithoutQueryOrFragment() {
        assertTrue(writer.write(request("page_view", null), null, "hashed-ip", "iPhone Mobile").tracked());
        NhatKyHanhVi row = saved();
        assertNull(row.getNguoiDung());
        assertEquals("direct", row.getUtmSource());
        assertEquals("/products/qua", row.getDuongDanTrang());
        assertEquals("mobile", row.getLoaiThietBi());
        assertEquals(now, row.getThoiDiem());
        assertEquals("hashed-ip", row.getIpBam());
    }

    @Test
    void firstTouchAndDeviceSurviveLaterMissingOrDifferentUtmAndGuestCanLogin() {
        NhatKyHanhVi first = new NhatKyHanhVi();
        first.setThoiDiem(now.minusMinutes(2));
        first.setUtmSource("facebook"); first.setUtmMedium("social"); first.setUtmCampaign("tet_2026");
        first.setLoaiThietBi("mobile");
        when(events.findFirstByMaPhienOrderByThoiDiemAscMaLogAsc("session-123")).thenReturn(Optional.of(first));
        EventTrackRequest changed = new EventTrackRequest("session-123", "product_view", "/products/qua", 3L,
                "google", "cpc", "another", "desktop");
        writer.write(changed, 7L, "hash", "");
        NhatKyHanhVi row = saved();
        assertSame(user, row.getNguoiDung());
        assertEquals("facebook", row.getUtmSource());
        assertEquals("social", row.getUtmMedium());
        assertEquals("tet_2026", row.getUtmCampaign());
        assertEquals("mobile", row.getLoaiThietBi());
    }

    @Test
    void sourceAndMediumAreNormalizedWhileCampaignCaseIsPreserved() {
        writer.write(new EventTrackRequest("session-123", "page_view", "/", null,
                " Facebook ", " Social ", "Tet_2026", "MOBILE"), null, "hash", "");
        NhatKyHanhVi row = saved();
        assertEquals("facebook", row.getUtmSource());
        assertEquals("social", row.getUtmMedium());
        assertEquals("Tet_2026", row.getUtmCampaign());
        assertEquals("mobile", row.getLoaiThietBi());
    }

    @Test
    void changingAccountOrLoggingOutRequiresANewSession() {
        NhatKyHanhVi first = new NhatKyHanhVi(); first.setNguoiDung(user); first.setThoiDiem(now);
        when(events.findFirstByMaPhienOrderByThoiDiemAscMaLogAsc("session-123")).thenReturn(Optional.of(first));
        when(events.findFirstByMaPhienAndNguoiDungIsNotNullOrderByThoiDiemAscMaLogAsc("session-123"))
                .thenReturn(Optional.of(first));
        assertThrows(AppException.class, () -> writer.write(request("page_view", null), null, "hash", ""));
        verify(events, never()).saveAndFlush(any());
    }

    @Test
    void thirtyMinutesIsAcceptedButAnyLongerRequiresANewSession() {
        NhatKyHanhVi first = new NhatKyHanhVi(); first.setThoiDiem(now.minusMinutes(30));
        when(events.findFirstByMaPhienOrderByThoiDiemAscMaLogAsc("session-123")).thenReturn(Optional.of(first));
        writer.write(request("page_view", null), null, "hash", "");
        first.setThoiDiem(now.minusMinutes(30).minusSeconds(1));
        assertThrows(AppException.class, () -> writer.write(request("page_view", null), null, "hash", ""));
        verify(events, times(1)).saveAndFlush(any());
    }

    @Test
    void purchaseChecksOwnerPaymentAndDoesNotInsertOnRetry() {
        DonHang order = new DonHang(); order.setMaDonHang(22L); order.setNguoiDung(user);
        when(events.lockOrder(22L)).thenReturn(Optional.of(order));
        when(events.findVerifiedPurchases(List.of(22L)))
                .thenReturn(List.of(new VerifiedPurchase(22L, 7L, BigDecimal.TEN, now.minusMinutes(1))));
        assertTrue(writer.write(request("purchase", 22L), 7L, "hash", "").tracked());
        NhatKyHanhVi existing = saved();
        when(events.findFirstByLoaiSuKienAndMaDoiTuongOrderByMaLogAsc("purchase", 22L))
                .thenReturn(Optional.of(existing));
        assertTrue(writer.write(request("purchase", 22L), 7L, "hash", "").tracked());
        verify(events, times(1)).saveAndFlush(any());
    }

    @Test
    void purchaseRejectsAnonymousWrongOwnerAndUnverifiedPayment() {
        assertThrows(AppException.class, () -> writer.write(request("purchase", 22L), null, "hash", ""));
        DonHang order = new DonHang(); order.setMaDonHang(22L);
        NguoiDung other = new NguoiDung(); other.setMaNguoiDung(8L); order.setNguoiDung(other);
        when(events.lockOrder(22L)).thenReturn(Optional.of(order));
        assertThrows(AppException.class, () -> writer.write(request("purchase", 22L), 7L, "hash", ""));
        order.setNguoiDung(user);
        assertThrows(AppException.class, () -> writer.write(request("purchase", 22L), 7L, "hash", ""));
        when(events.findVerifiedPurchases(List.of(22L)))
                .thenReturn(List.of(new VerifiedPurchase(22L, 7L, BigDecimal.TEN, now.plusMinutes(1))));
        assertThrows(AppException.class, () -> writer.write(request("purchase", 22L), 7L, "hash", ""));
        verify(events, never()).saveAndFlush(any());
    }

    @Test
    void productEventsRequireAnExistingProduct() {
        assertThrows(AppException.class, () -> writer.write(request("product_view", null), null, "hash", ""));
        assertThrows(AppException.class, () -> writer.write(request("add_to_cart", 404L), null, "hash", ""));
        verify(events, never()).saveAndFlush(any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"https://evil.invalid/", "//evil.invalid/", "/<script>", "/path\\file", "/broken%"})
    void unsafePathsAreRejected(String path) {
        EventTrackRequest request = new EventTrackRequest("session-123", "page_view", path, null,
                null, null, null, null);
        assertThrows(AppException.class, () -> writer.write(request, null, "hash", ""));
        verifyNoInteractions(events);
    }

    @Test
    void unicodeCaseNormalizationCannotOverflowTheDatabaseColumn() {
        EventTrackRequest request = new EventTrackRequest("session-123", "page_view", "/", null,
                "\u0130".repeat(50), null, null, null);
        AppException failure = assertThrows(AppException.class,
                () -> writer.write(request, null, "hash", ""));
        assertTrue(failure.getFields().containsKey("utmSource"));
        verifyNoInteractions(events);
    }

    @Test
    void inactiveAccountAndMarkupUtmAreRejected() {
        user.setTrangThai("DISABLED");
        assertThrows(AppException.class, () -> writer.write(request("page_view", null), 7L, "hash", ""));
        assertThrows(AppException.class, () -> writer.write(new EventTrackRequest("session-123", "page_view", "/",
                null, "<script>", null, null, null), null, "hash", ""));
        verify(events, never()).saveAndFlush(any());
    }
}
