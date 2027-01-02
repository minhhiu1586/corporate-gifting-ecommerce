package vn.quatangviet.backend.model.dto.auth;

import java.time.LocalDateTime;

public record AdminUserItemResponse(
        Long maNguoiDung,
        String email,
        String hoTen,
        String soDienThoai,
        String vaiTro,
        String tenCongTy,
        String maSoThue,
        String trangThai,
        LocalDateTime ngayTao
) {
}
