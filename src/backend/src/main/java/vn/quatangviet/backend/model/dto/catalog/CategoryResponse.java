package vn.quatangviet.backend.model.dto.catalog;

public record CategoryResponse(
        Long maDanhMuc,
        String tenDanhMuc,
        String duongDanSlug,
        String dipLe,
        String moTa,
        String anhBiaUrl,
        Integer thuTuHienThi) {
}
