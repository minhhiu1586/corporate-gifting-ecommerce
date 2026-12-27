package vn.quatangviet.backend.model.dto.marketing;

import java.time.LocalDate;

public record SavedEventResponse(
        Long maSuKien,
        String tenSuKien,
        String loaiSuKien,
        LocalDate ngayDienRa,
        Integer nhacTruocSoNgay,
        String ghiChu,
        Boolean trangThai) {
}
