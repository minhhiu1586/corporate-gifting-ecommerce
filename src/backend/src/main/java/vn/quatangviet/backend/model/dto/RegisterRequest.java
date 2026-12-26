package vn.quatangviet.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import static io.swagger.v3.oas.annotations.media.Schema.AccessMode.WRITE_ONLY;
import static io.swagger.v3.oas.annotations.media.Schema.RequiredMode.REQUIRED;

public record RegisterRequest(
    @Schema(description = "Địa chỉ email", example = "an@example.com", requiredMode = REQUIRED)
    @NotBlank(message = "Vui lòng nhập địa chỉ email")
    @Email(message = "Địa chỉ email chưa hợp lệ")
    @Size(max = 100, message = "Email tối đa 100 ký tự")
    String email,

    @Schema(description = "Từ 8 đến 64 ký tự, có chữ hoa, chữ thường và số.",
        example = "QuaTang2026", requiredMode = REQUIRED, accessMode = WRITE_ONLY)
    @NotBlank(message = "Vui lòng nhập mật khẩu")
    @Size(min = 8, max = 64, message = "Mật khẩu từ 8 đến 64 ký tự")
    @Pattern(
        regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).*$",
        message = "Mật khẩu cần có chữ hoa, chữ thường và số"
    )
    String password,

    @Schema(description = "Họ và tên người đăng ký", example = "Nguyễn An", requiredMode = REQUIRED)
    @NotBlank(message = "Vui lòng nhập họ tên")
    @Size(min = 2, max = 100, message = "Họ tên từ 2 đến 100 ký tự")
    String hoTen,

    @Schema(description = "Số di động Việt Nam hoặc số quốc tế bắt đầu bằng dấu +",
        example = "0901234567", requiredMode = REQUIRED)
    @NotBlank(message = "Vui lòng nhập số điện thoại")
    @Size(max = 15, message = "Số điện thoại tối đa 15 ký tự")
    @Pattern(
        regexp = "^(\\+[1-9][0-9]{6,13}|0(3|5|7|8|9)[0-9]{8})$",
        message = "Số điện thoại không hợp lệ"
    )
    String soDienThoai,

    @Schema(description = "Loại tài khoản", example = "DOANH_NGHIEP",
        allowableValues = {"KHACH_HANG", "DOANH_NGHIEP"}, requiredMode = REQUIRED)
    @NotBlank(message = "Vui lòng chọn loại tài khoản")
    String vaiTro,

    @Schema(description = "Bắt buộc với doanh nghiệp, từ 2 đến 150 ký tự.", example = "Công ty TNHH An Việt")
    @Size(max = 150, message = "Tên công ty tối đa 150 ký tự")
    String tenCongTy,

    @Schema(description = "Doanh nghiệp cần 10 hoặc 13 số. Có thể thêm dấu gạch nối trước 3 số cuối.",
        example = "0312345678-001")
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
        if (maSoThue != null && maSoThue.matches("[0-9]{13}")) {
            maSoThue = maSoThue.substring(0, 10) + "-" + maSoThue.substring(10);
        }
    }

    public boolean corporateAccount() {
        return "DOANH_NGHIEP".equalsIgnoreCase(vaiTro);
    }

    private static String stripIfPresent(String value) {
        return value == null ? null : value.strip();
    }
}
