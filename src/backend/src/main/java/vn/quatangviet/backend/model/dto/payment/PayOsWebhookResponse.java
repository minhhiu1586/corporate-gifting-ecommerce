package vn.quatangviet.backend.model.dto.payment;

public record PayOsWebhookResponse(
        boolean verified,
        String soDonHang,
        String trangThai) {
}
