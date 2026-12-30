package vn.quatangviet.backend.exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

public enum ErrorCode {
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Vui lòng kiểm tra lại thông tin đã nhập"),
    INVALID_REQUEST_BODY(HttpStatus.BAD_REQUEST, "Định dạng dữ liệu chưa hợp lệ"),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập để tiếp tục"),
    FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn không có quyền truy cập"),
    NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy nội dung yêu cầu"),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "Thao tác này không được hỗ trợ"),
    UNSUPPORTED_MEDIA_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Định dạng gửi lên không được hỗ trợ"),
    DATA_CONFLICT(HttpStatus.CONFLICT, "Chưa thể lưu, vui lòng kiểm tra lại thông tin"),
    INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Đã xảy ra lỗi, vui lòng thử lại sau"),

    DUPLICATE_EMAIL(HttpStatus.CONFLICT, "Email này đã được sử dụng"),
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng"),
    ACCOUNT_DISABLED(HttpStatus.FORBIDDEN, "Tài khoản của bạn đã bị vô hiệu hóa"),
    ACCOUNT_LOCKED(HttpStatus.LOCKED, "Tài khoản tạm khóa, vui lòng thử lại sau"),
    MISSING_REFRESH_TOKEN(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn"),
    INVALID_TOKEN(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập lại để tiếp tục"),
    TOKEN_EXPIRED(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn"),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"),
    SESSION_USER_NOT_FOUND(HttpStatus.UNAUTHORIZED, "USER_NOT_FOUND", "Tài khoản không tồn tại"),

    CATEGORY_NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy danh mục sản phẩm"),
    PRODUCT_NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy hộp quà"),
    CAMPAIGN_NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy chiến dịch mùa vụ"),
    DUPLICATE_SKU(HttpStatus.CONFLICT, "Mã SKU này đã tồn tại"),
    DUPLICATE_SLUG(HttpStatus.CONFLICT, "Đường dẫn này đã được sử dụng"),
    INVALID_PRICE_RANGE(HttpStatus.BAD_REQUEST, "Khoảng giá lọc chưa hợp lệ"),
    INVALID_DATE_RANGE(HttpStatus.BAD_REQUEST, "Ngày kết thúc phải sau ngày bắt đầu"),
    INVALID_DISCOUNT_TIERS(HttpStatus.BAD_REQUEST, "Bậc chiết khấu số lượng chưa hợp lệ"),
    INVALID_COMBO_JSON(HttpStatus.BAD_REQUEST, "Thành phần hộp quà chưa đúng định dạng"),

    TEMPLATE_NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy mẫu thiệp"),
    GREETING_NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "Thiệp này hiện chưa khả dụng"),
    PRODUCT_NOT_CUSTOMIZABLE(HttpStatus.BAD_REQUEST, "Hộp quà này chưa hỗ trợ cá nhân hóa"),
    ADDRESS_NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy địa chỉ này"),
    ADDRESS_LIMIT_REACHED(HttpStatus.CONFLICT, "Sổ địa chỉ của bạn đã đầy"),
    FAVORITE_LIMIT_REACHED(HttpStatus.CONFLICT, "Danh sách thiết kế yêu thích đã đầy"),
    INVALID_UPLOAD_FILE(HttpStatus.BAD_REQUEST, "Chỉ hỗ trợ ảnh PNG hoặc JPG tối đa 5MB"),
    INVALID_UPLOAD_FOLDER(HttpStatus.BAD_REQUEST, "Thư mục lưu ảnh không hợp lệ"),
    UPLOAD_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "Tạm thời chưa thể tải ảnh lên"),
    PAYMENT_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "Tạm thời chưa thể xử lý thanh toán"),
    UPLOAD_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể tải ảnh lên lúc này"),
    INVALID_CANVAS_JSON(HttpStatus.BAD_REQUEST, "Dữ liệu thiết kế thiệp chưa đúng định dạng"),
    RATE_LIMIT_EXCEEDED(HttpStatus.TOO_MANY_REQUESTS, "Vui lòng quét lại sau 1 phút"),

    CART_ITEM_NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy sản phẩm trong giỏ hàng"),
    CART_EMPTY(HttpStatus.BAD_REQUEST, "Giỏ hàng hiện đang trống"),
    DRAFT_CONFLICT(HttpStatus.CONFLICT, "Bản nháp đã thay đổi, vui lòng tải lại"),
    PRODUCT_UNAVAILABLE(HttpStatus.CONFLICT, "Hộp quà này đã ngừng bán"),
    OUT_OF_STOCK(HttpStatus.CONFLICT, "Số lượng vượt quá tồn kho hiện có"),
    DESIGN_NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy thiết kế thiệp"),
    DESIGN_PRODUCT_MISMATCH(HttpStatus.BAD_REQUEST, "Thiết kế này dành cho hộp quà khác"),
    SHIPMENT_QTY_MISMATCH(HttpStatus.BAD_REQUEST, "Tổng số hộp giao không khớp giỏ hàng"),
    ORDER_TOTAL_CHANGED(HttpStatus.CONFLICT, "Tổng tiền đã đổi. Vui lòng xác nhận lại"),
    INVALID_SHIPMENT_ALLOCATION(HttpStatus.BAD_REQUEST, "Vui lòng kiểm tra cách chia quà"),
    VAT_INFO_REQUIRED(HttpStatus.BAD_REQUEST, "Vui lòng bổ sung thông tin xuất hóa đơn"),
    ORDER_NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy đơn hàng"),
    REVIEW_PHOTO_LIMIT(HttpStatus.CONFLICT, "Mỗi đánh giá chỉ được có 5 ảnh"),
    REVIEW_PHOTO_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh đánh giá"),
    REVIEW_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy đánh giá này"),
    REVIEW_NOT_DELIVERED(HttpStatus.CONFLICT, "Chỉ đánh giá sau khi nhận hàng"),
    REVIEW_DUPLICATE(HttpStatus.CONFLICT, "Bạn đã đánh giá hộp quà này"),
    REVIEW_PRODUCT_INVALID(HttpStatus.BAD_REQUEST, "Hộp quà không thuộc đơn hàng này"),
    ORDER_CANCEL_LOCKED(HttpStatus.BAD_REQUEST, "Bạn không thể tự hủy đơn này"),
    INVALID_ORDER_STATUS(HttpStatus.BAD_REQUEST, "Trạng thái đơn hàng không hợp lệ"),
    INVALID_VOUCHER(HttpStatus.BAD_REQUEST, "Mã giảm giá không hợp lệ"),
    INVALID_PAYMENT_SIGNATURE(HttpStatus.BAD_REQUEST, "Chữ ký xác thực thanh toán không hợp lệ"),
    PAYMENT_AMOUNT_MISMATCH(HttpStatus.BAD_REQUEST, "Số tiền thanh toán không khớp đơn hàng"),
    ORDER_NOT_PAYABLE(HttpStatus.BAD_REQUEST, "Đơn hàng này không ở trạng thái chờ thanh toán"),
    PAYMENT_WINDOW_CLOSED(HttpStatus.BAD_REQUEST, "ORDER_NOT_PAYABLE", "Đơn hàng đã hết hạn thanh toán"),
    INVOICE_NOT_AVAILABLE(HttpStatus.BAD_REQUEST, "Chỉ xuất hóa đơn cho đơn đã thanh toán"),
    DUPLICATE_VOUCHER_CODE(HttpStatus.CONFLICT, "Mã giảm giá này đã tồn tại"),
    SAVED_EVENT_NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy sự kiện đã lưu");

    private final HttpStatus status;
    private final String code;
    private final String message;

    ErrorCode(HttpStatus status, String message) {
        this(status, null, message);
    }

    ErrorCode(HttpStatus status, String code, String message) {
        this.status = status;
        this.code = code == null ? name() : code;
        this.message = message;
    }

    public HttpStatus status() { return status; }
    public String code() { return code; }
    public String message() { return message; }

    public Map<String, String> fields() {
        return this == DUPLICATE_EMAIL ? Map.of("email", message) : Map.of();
    }
}
