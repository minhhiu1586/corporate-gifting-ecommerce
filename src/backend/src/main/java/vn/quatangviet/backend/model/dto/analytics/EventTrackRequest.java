package vn.quatangviet.backend.model.dto.analytics;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** API-31. Identity, IP and timestamp are supplied by the server, never by this body. */
public record EventTrackRequest(
        @NotBlank(message = "Vui lòng cung cấp mã phiên")
        @Pattern(regexp = "[A-Za-z0-9][A-Za-z0-9_-]{0,63}", message = "Mã phiên chỉ gồm chữ, số, gạch ngang và gạch dưới, tối đa 64 ký tự")
        String maPhien,
        @NotBlank(message = "Vui lòng cung cấp loại sự kiện")
        @Pattern(regexp = "page_view|product_view|open_editor|add_to_cart|begin_checkout|purchase", message = "Loại sự kiện không được hỗ trợ")
        String loaiSuKien,
        @NotBlank(message = "Vui lòng cung cấp đường dẫn trang")
        @Size(max = 255, message = "Đường dẫn không vượt quá 255 ký tự")
        String duongDanTrang,
        @Positive(message = "Mã đối tượng phải lớn hơn 0") Long maDoiTuong,
        @Size(max = 50, message = "Nguồn UTM không vượt quá 50 ký tự") String utmSource,
        @Size(max = 50, message = "Phương tiện UTM không vượt quá 50 ký tự") String utmMedium,
        @Size(max = 80, message = "Chiến dịch UTM không vượt quá 80 ký tự") String utmCampaign,
        @Pattern(regexp = "(?i)desktop|mobile|tablet", message = "Loại thiết bị phải là desktop, mobile hoặc tablet")
        String loaiThietBi) {
}
