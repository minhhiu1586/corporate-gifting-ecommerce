package vn.quatangviet.backend.service.marketing;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.SuKienDaLuu;
import vn.quatangviet.backend.repository.marketing.SuKienDaLuuRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReminderSchedulerServiceTest {

    @Mock private SuKienDaLuuRepository events;
    @Mock private MucGioHangRepository cartItems;
    @Mock private BrevoEmailService emailService;

    private ReminderSchedulerService scheduler;

    @BeforeEach
    void setUp() {
        scheduler = new ReminderSchedulerService(events, cartItems, emailService);
    }

    @Test
    void sendEventReminders_dueEvent_sendsEmailAndMarksCurrentYear() {
        NguoiDung user = new NguoiDung();
        user.setEmail("hr@congtyabc.vn");
        user.setHoTen("Nguyễn Văn An");

        SuKienDaLuu dueEvent = new SuKienDaLuu();
        dueEvent.setNguoiDung(user);
        dueEvent.setTenSuKien("Quà Tết Đối Tác");
        dueEvent.setNgayDienRa(LocalDate.now().plusDays(5));
        dueEvent.setNhacTruocSoNgay(14);
        dueEvent.setTrangThai(true);

        when(events.findByTrangThaiTrue()).thenReturn(List.of(dueEvent));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString(), anyString())).thenReturn(true);

        int sent = scheduler.sendEventReminders();

        assertEquals(1, sent);
        assertEquals(LocalDate.now().getYear(), dueEvent.getNamNhacGanNhat());
        verify(emailService).sendHtmlEmail(
                eq("hr@congtyabc.vn"),
                eq("Nguyễn Văn An"),
                contains("Quà Tết Đối Tác"),
                contains("utm_source=email&utm_medium=reminder&utm_campaign=event_reminder"));
        verify(events).save(dueEvent);
    }

    @Test
    void sendAbandonedCartReminders_staleItems_sendsOneEmailPerUserAndMarksFlag() {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(1L);
        user.setEmail("hr@congtyabc.vn");
        user.setHoTen("Nguyễn Văn An");

        MucGioHang stale = new MucGioHang();
        stale.setNguoiDung(user);
        stale.setSoLuong(10);
        stale.setDaGuiNhacBoQuen(false);

        when(cartItems.findByDaGuiNhacBoQuenFalseAndNgayCapNhatBefore(any(LocalDateTime.class)))
                .thenReturn(List.of(stale));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString(), anyString())).thenReturn(true);

        int sent = scheduler.sendAbandonedCartReminders();

        assertEquals(1, sent);
        assertTrue(stale.getDaGuiNhacBoQuen());
        verify(emailService).sendHtmlEmail(
                eq("hr@congtyabc.vn"),
                eq("Nguyễn Văn An"),
                contains("Giỏ hàng"),
                contains("utm_source=email&utm_medium=reminder&utm_campaign=abandoned_cart"));
        verify(cartItems).saveAll(List.of(stale));
    }
}
