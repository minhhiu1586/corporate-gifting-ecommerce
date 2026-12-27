package vn.quatangviet.backend.model.dto.design;

import jakarta.validation.constraints.Size;

public record QrScanRequest(
        @Size(max = 20, message = "Loại thiết bị không vượt quá 20 ký tự")
        String loaiThietBi,

        @Size(max = 255, message = "Thông tin trình duyệt không vượt quá 255 ký tự")
        String userAgent,

        @Size(max = 80, message = "Khu vực không vượt quá 80 ký tự")
        String quocGiaTinh) {
}
