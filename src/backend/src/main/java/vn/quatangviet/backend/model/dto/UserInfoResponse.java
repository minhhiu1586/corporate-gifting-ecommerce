package vn.quatangviet.backend.model.dto;

public record UserInfoResponse(
    Long maNguoiDung,
    String email,
    String hoTen,
    String soDienThoai,
    String vaiTro,
    String tenCongTy,
    String maSoThue
) {}
