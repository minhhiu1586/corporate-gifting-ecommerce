package vn.quatangviet.backend.service.marketing;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.marketing.SavedEventCreateRequest;
import vn.quatangviet.backend.model.dto.marketing.SavedEventCreateResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.SuKienDaLuu;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.marketing.SuKienDaLuuRepository;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SavedEventServiceTest {

    @Mock private SuKienDaLuuRepository events;
    @Mock private NguoiDungRepository users;

    private SavedEventService service;

    @BeforeEach
    void setUp() {
        service = new SavedEventService(events, users);
    }

    @Test
    void createEvent_valid_returnsIdAndActiveStatus() {
        NguoiDung user = new NguoiDung();
        user.setMaNguoiDung(1L);
        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(events.save(any(SuKienDaLuu.class))).thenAnswer(inv -> {
            SuKienDaLuu e = inv.getArgument(0);
            e.setMaSuKien(8L);
            return e;
        });

        SavedEventCreateResponse res = service.createEvent(1L, new SavedEventCreateRequest(
                "Kỷ niệm thành lập công ty", "DOANH_NGHIEP",
                LocalDate.now().plusDays(10), 14, "Đặt 50 hộp quà"));

        assertEquals(8L, res.maSuKien());
        assertEquals(1, res.trangThai());
    }

    @Test
    void deleteEvent_notOwner_throwsForbidden() {
        NguoiDung owner = new NguoiDung();
        owner.setMaNguoiDung(99L);
        SuKienDaLuu event = new SuKienDaLuu();
        event.setMaSuKien(5L);
        event.setNguoiDung(owner);

        when(events.findById(5L)).thenReturn(Optional.of(event));

        AppException ex = assertThrows(AppException.class, () -> service.deleteEvent(1L, 5L));
        assertEquals(ErrorCode.FORBIDDEN, ex.getErrorCode());
    }
}
