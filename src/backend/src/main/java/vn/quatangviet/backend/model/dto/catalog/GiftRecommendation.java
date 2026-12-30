package vn.quatangviet.backend.model.dto.catalog;

import java.math.BigDecimal;

public record GiftRecommendation(Long maHopQua, String tenHopQua, String duongDanSlug, String anhDaiDienUrl,
                                 int soLuong, BigDecimal donGia, BigDecimal phanTramGiam,
                                 BigDecimal giamTheoSoLuong, BigDecimal tongPhuPhiPremium,
                                 BigDecimal tongDuKien, BigDecimal diemTrungBinh, long soDanhGia,
                                 String lyDo) {}
