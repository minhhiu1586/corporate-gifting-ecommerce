package vn.quatangviet.backend.model.dto.catalog;

public record AdminProductResponse(
        Long maHopQua,
        String maSku,
        String tenHopQua,
        String duongDanSlug,
        String trangThai,
        java.util.List<String> doiTuongNhan) {
}
