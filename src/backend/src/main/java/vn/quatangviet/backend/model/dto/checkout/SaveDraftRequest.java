package vn.quatangviet.backend.model.dto.checkout;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Schema(example = """
        {"duLieu":{"shipments":[{"tenNguoiNhan":"Nguyễn An","sdtNguoiNhan":"090",
        "maTinh":"79","maPhuongXa":"26740","tinhThanh":"Thành phố Hồ Chí Minh",
        "phuongXa":"Phường Sài Gòn","viDo":10.7735,"kinhDo":106.7025,"soHopGiao":1}]}}
        """)
public record SaveDraftRequest(
        @Schema(description = "Bỏ trống khi tạo. Khi sửa, gửi phiên bản vừa nhận.", example = "")
        @Size(max = 36, message = "Vui lòng tải lại bản nháp")
        String phienBan,

        @NotNull(message = "Vui lòng gửi thông tin đang nhập")
        @Valid CheckoutDraftData duLieu) {

    public SaveDraftRequest {
        if (phienBan != null && phienBan.isBlank()) {
            phienBan = null;
        }
    }
}
