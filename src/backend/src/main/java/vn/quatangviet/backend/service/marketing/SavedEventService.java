package vn.quatangviet.backend.service.marketing;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.marketing.SavedEventCreateRequest;
import vn.quatangviet.backend.model.dto.marketing.SavedEventCreateResponse;
import vn.quatangviet.backend.model.dto.marketing.SavedEventResponse;
import vn.quatangviet.backend.model.dto.order.DeleteResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.SuKienDaLuu;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.marketing.SuKienDaLuuRepository;

import java.util.List;
import java.util.Objects;

@Service
public class SavedEventService {

    private final SuKienDaLuuRepository events;
    private final NguoiDungRepository users;

    public SavedEventService(SuKienDaLuuRepository events, NguoiDungRepository users) {
        this.events = events;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<SavedEventResponse> listUserEvents(Long userId) {
        return events.findByNguoiDung_MaNguoiDungAndTrangThaiTrueOrderByNgayDienRaAsc(userId)
                .stream()
                .map(e -> new SavedEventResponse(
                        e.getMaSuKien(),
                        e.getTenSuKien(),
                        e.getLoaiSuKien(),
                        e.getNgayDienRa(),
                        e.getNhacTruocSoNgay(),
                        e.getGhiChu(),
                        e.getTrangThai()))
                .toList();
    }

    @Transactional
    public SavedEventCreateResponse createEvent(Long userId, SavedEventCreateRequest request) {
        NguoiDung user = users.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        SuKienDaLuu event = new SuKienDaLuu();
        event.setNguoiDung(user);
        event.setTenSuKien(request.tenSuKien().trim());
        event.setLoaiSuKien(request.loaiSuKien() != null ? request.loaiSuKien().trim() : null);
        event.setNgayDienRa(request.ngayDienRa());
        event.setNhacTruocSoNgay(request.nhacTruocSoNgay());
        event.setGhiChu(request.ghiChu() != null ? request.ghiChu().trim() : null);
        event.setTrangThai(true);

        SuKienDaLuu saved = events.save(event);
        return new SavedEventCreateResponse(saved.getMaSuKien(), 1);
    }

    @Transactional
    public DeleteResponse deleteEvent(Long userId, Long eventId) {
        SuKienDaLuu event = events.findById(eventId)
                .orElseThrow(() -> new AppException(ErrorCode.SAVED_EVENT_NOT_FOUND));
        if (!Objects.equals(event.getNguoiDung().getMaNguoiDung(), userId)) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
        events.delete(event);
        return new DeleteResponse(true);
    }
}
