package vn.quatangviet.backend.model.dto.design;

public record GreetingDetailResponse(
        String maDuyNhat,
        String tenNguoiGui,
        String tenNguoiNhan,
        String loiChuc,
        String duongDanVideo,
        String nhacNenUrl,
        String anhThiepUrl,
        Boolean daKichHoat) {
}
