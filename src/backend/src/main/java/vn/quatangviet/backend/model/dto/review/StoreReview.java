package vn.quatangviet.backend.model.dto.review;

public record StoreReview(@com.fasterxml.jackson.annotation.JsonUnwrapped ReviewItem review, String tenHopQua, String duongDanSlug, String anhDaiDienUrl) {}
