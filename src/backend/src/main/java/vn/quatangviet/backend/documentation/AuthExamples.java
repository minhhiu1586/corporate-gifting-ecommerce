package vn.quatangviet.backend.documentation;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.examples.Example;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.auth.LoginResponse;
import vn.quatangviet.backend.model.dto.auth.TokenResponse;
import vn.quatangviet.backend.model.dto.auth.UserInfoResponse;

import java.util.Map;

import static vn.quatangviet.backend.documentation.ErrorResponses.alternatives;
import static vn.quatangviet.backend.documentation.ErrorResponses.error;
import static vn.quatangviet.backend.documentation.ErrorResponses.invalidInput;
import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

public final class AuthExamples {

    static final String PERSONAL = """
        {
          "email": "minh@example.com",
          "password": "QuaTang2026",
          "hoTen": "Trần Minh",
          "soDienThoai": "0912345678",
          "vaiTro": "KHACH_HANG"
        }
        """;

    static final String CORPORATE = """
        {
          "email": "an@example.com",
          "password": "QuaTang2026",
          "hoTen": "Nguyễn An",
          "soDienThoai": "0901234567",
          "vaiTro": "DOANH_NGHIEP",
          "tenCongTy": "Công ty TNHH An Việt",
          "maSoThue": "0312345678-001"
        }
        """;

    private AuthExamples() {}

    public static void addTo(Components components) {
        addSuccessExamples(components);
        addErrors(components);
    }

    private static void addSuccessExamples(Components components) {
        var user = new UserInfoResponse(5L, "an@example.com", "Nguyễn An", "0901234567",
            "DOANH_NGHIEP", "Công ty TNHH An Việt", "0312345678-001");
        var login = new LoginResponse("access-token-mau", user);
        var refresh = new TokenResponse("access-token-moi");
        components
            .addExamples("Registered", success(user, "Bạn đã đăng ký thành công"))
            .addExamples("LoggedIn", success(login, "Bạn đã đăng nhập thành công"))
            .addExamples("Refreshed", success(refresh, "Đã làm mới phiên đăng nhập"))
            .addExamples("LoggedOut", success(Map.of("message", "Đã đăng xuất"), "Bạn đã đăng xuất thành công"))
            .addExamples("CurrentUser", success(user, "Đã tải thông tin tài khoản"));
    }

    private static void addErrors(Components components) {
        components
            .addResponses("InvalidRegistration", invalidInput(Map.of(
                "hoTen", "Vui lòng nhập họ tên", "maSoThue", "Mã số thuế chưa đúng định dạng")))
            .addResponses("InvalidLogin", invalidInput(Map.of(
                "email", "Địa chỉ email chưa hợp lệ", "password", "Vui lòng nhập mật khẩu")))
            .addResponses("RegistrationConflict", alternatives("Thông tin đăng ký bị trùng hoặc xung đột",
                ErrorCode.DUPLICATE_EMAIL, ErrorCode.DATA_CONFLICT))
            .addResponses("InvalidCredentials", error(ErrorCode.INVALID_CREDENTIALS))
            .addResponses("InvalidSession", alternatives("Cần đăng nhập lại",
                ErrorCode.MISSING_REFRESH_TOKEN, ErrorCode.INVALID_TOKEN,
                ErrorCode.TOKEN_EXPIRED, ErrorCode.SESSION_USER_NOT_FOUND))
            .addResponses("Disabled", error(ErrorCode.ACCOUNT_DISABLED))
            .addResponses("Locked", error(ErrorCode.ACCOUNT_LOCKED))
            .addResponses("UserNotFound", error(ErrorCode.USER_NOT_FOUND));
    }

    private static Example success(Object data, String message) {
        return new Example().value(ok(data, message));
    }
}
