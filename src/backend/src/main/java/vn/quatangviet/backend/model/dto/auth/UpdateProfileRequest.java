package vn.quatangviet.backend.model.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Vui lòng nhập họ và tên")
        @Size(min = 2, max = 100, message = "Họ tên từ 2 đến 100 ký tự")
        String hoTen,
        @Size(max = 15, message = "Số điện thoại tối đa 15 ký tự")
        String soDienThoai,
        @Size(max = 150, message = "Tên công ty tối đa 150 ký tự")
        String tenCongTy,
        @Size(max = 20, message = "Mã số thuế tối đa 20 ký tự")
        String maSoThue,
        @Size(max = 255, message = "Địa chỉ xuất VAT tối đa 255 ký tự")
        String diaChiXuatVat
) {
}
