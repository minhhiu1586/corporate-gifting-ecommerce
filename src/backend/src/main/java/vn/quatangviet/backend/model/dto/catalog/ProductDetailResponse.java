package vn.quatangviet.backend.model.dto.catalog;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.List;

public record ProductDetailResponse(
        ProductSummaryResponse hopQua,
        String moTaChiTiet,
        JsonNode thanhPhanCombo,
        List<QuantityDiscountDto> chietKhauSoLuong,
        List<String> doiTuongNhan) {
}
