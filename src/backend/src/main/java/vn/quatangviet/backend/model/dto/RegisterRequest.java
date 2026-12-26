package vn.quatangviet.backend.model.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
    @NotBlank(message = "Vui lòng nhập email")
    @Email(message = "Email không hợp lệ")
    @Size(max = 100, message = "Email tối đa 100 ký tự")
    String email,

    @NotBlank(message = "Vui lòng nhập mật khẩu")
    @Size(min = 8, max = 64, message = "Mật khẩu từ 8 đến 64 ký tự")
    @Pattern(
        regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).*$",
        message = "Mật khẩu cần có chữ hoa, chữ thường và số"
    )
    String password,

    @NotBlank(message = "Vui lòng nhập họ tên")
    @Size(min = 2, max = 100, message = "Họ tên từ 2 đến 100 ký tự")
    String hoTen,

    @NotBlank(message = "Vui lòng nhập số điện thoại")
    @Size(max = 15, message = "Số điện thoại tối đa 15 ký tự")
    @Pattern(
        regexp = "^(\\+[1-9][0-9]{6,13}|0(3|5|7|8|9)[0-9]{8})$",
        message = "Số điện thoại không hợp lệ"
    )
    String soDienThoai,

    String vaiTro,

    @Size(max = 150, message = "Tên công ty tối đa 150 ký tự")
    String tenCongTy,

    @Size(max = 20, message = "Mã số thuế tối đa 20 ký tự")
    String maSoThue
) {
    public RegisterRequest {
        email = stripIfPresent(email);
        hoTen = stripIfPresent(hoTen);
        soDienThoai = stripIfPresent(soDienThoai);
        vaiTro = stripIfPresent(vaiTro);
        tenCongTy = stripIfPresent(tenCongTy);
        maSoThue = stripIfPresent(maSoThue);
    }

    private static String stripIfPresent(String value) {
        return value == null ? null : value.strip();
    }
}
