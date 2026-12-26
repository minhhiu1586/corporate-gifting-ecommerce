package vn.quatangviet.backend.exception;

import vn.quatangviet.backend.model.dto.ApiError;

import java.util.Map;

public final class ApiErrors {

    public static final ApiError INVALID_REQUEST_BODY = new ApiError("INVALID_REQUEST_BODY", "Định dạng dữ liệu chưa hợp lệ");
    public static final ApiError UNAUTHORIZED = new ApiError("UNAUTHORIZED", "Vui lòng đăng nhập để tiếp tục");
    public static final ApiError FORBIDDEN = new ApiError("FORBIDDEN", "Bạn không có quyền truy cập");
    public static final ApiError SERVER_ERROR = new ApiError("INTERNAL_SERVER_ERROR", "Đã xảy ra lỗi, vui lòng thử lại");
    public static final ApiError INVALID_CREDENTIALS = new ApiError("INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng");
    public static final ApiError TOKEN_EXPIRED = new ApiError("TOKEN_EXPIRED", "Phiên đăng nhập đã hết hạn");
    public static final ApiError ACCOUNT_DISABLED = new ApiError("ACCOUNT_DISABLED", "Tài khoản của bạn đã bị vô hiệu hóa");
    public static final ApiError ACCOUNT_LOCKED = new ApiError("ACCOUNT_LOCKED", "Tài khoản tạm khóa, vui lòng thử lại sau");
    public static final ApiError USER_NOT_FOUND = new ApiError("USER_NOT_FOUND", "Không tìm thấy tài khoản");

    public static final ApiError MISSING_REFRESH_TOKEN = new ApiError("MISSING_REFRESH_TOKEN", TOKEN_EXPIRED.message());
    public static final ApiError INVALID_TOKEN = new ApiError("INVALID_TOKEN", "Vui lòng đăng nhập lại để tiếp tục");
    public static final ApiError SESSION_USER_NOT_FOUND = new ApiError("USER_NOT_FOUND", "Tài khoản không tồn tại");

    private ApiErrors() {}

    public static ApiError duplicateEmail() {
        String message = "Email này đã được sử dụng";
        return new ApiError("DUPLICATE_EMAIL", message, Map.of("email", message));
    }

    public static ApiError validation(Map<String, String> fields) {
        return new ApiError("VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin đã nhập", fields);
    }
}
