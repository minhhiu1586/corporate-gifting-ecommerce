package vn.quatangviet.backend.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import vn.quatangviet.backend.model.dto.common.ApiResponse;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(AppException.class)
    public ResponseEntity<ApiResponse<Void>> handleAppException(AppException ex) {
        ErrorCode error = ex.getErrorCode();
        return ResponseEntity.status(error.status()).contentType(MediaType.APPLICATION_JSON)
                .body(ApiResponse.fail(error, ex.getMessage(), ex.getFields()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException ex) {
        return handleAppException(AppException.validation(ex.getBindingResult()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Void>> handleUnreadableBody() {
        return failure(ErrorCode.INVALID_REQUEST_BODY);
    }

    @ExceptionHandler({MaxUploadSizeExceededException.class, MissingServletRequestPartException.class})
    public ResponseEntity<ApiResponse<Void>> handleUploadErrors() {
        return failure(ErrorCode.INVALID_UPLOAD_FILE);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiResponse<Void>> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        String param = ex.getName() == null ? "thamSo" : ex.getName();
        String message = switch (param) {
            case "from", "to" -> "Vui lòng chọn lại ngày cần lọc";
            case "page", "limit" -> "Vui lòng nhập số nguyên dương";
            case "minPrice", "maxPrice" -> "Vui lòng nhập giá bằng số";
            default -> "Vui lòng kiểm tra lại giá trị đã nhập";
        };
        return handleAppException(AppException.forField(ErrorCode.VALIDATION_ERROR, param, message));
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ApiResponse<Void>> handleMissingParam(MissingServletRequestParameterException ex) {
        String param = ex.getParameterName();
        return handleAppException(AppException.forField(ErrorCode.VALIDATION_ERROR, param,
                "Vui lòng bổ sung thông tin còn thiếu"));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDenied() {
        return failure(ErrorCode.FORBIDDEN);
    }

    @ExceptionHandler({NoHandlerFoundException.class, NoResourceFoundException.class})
    public ResponseEntity<ApiResponse<Void>> handleNotFound() {
        return failure(ErrorCode.NOT_FOUND);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Void>> handleMethodNotAllowed(HttpRequestMethodNotSupportedException ex) {
        ErrorCode error = ErrorCode.METHOD_NOT_ALLOWED;
        return ResponseEntity.status(error.status()).headers(ex.getHeaders()).body(ApiResponse.fail(error));
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ApiResponse<Void>> handleUnsupportedMedia(HttpMediaTypeNotSupportedException ex) {
        ErrorCode error = ErrorCode.UNSUPPORTED_MEDIA_TYPE;
        return ResponseEntity.status(error.status()).headers(ex.getHeaders()).body(ApiResponse.fail(error));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse<Void>> handleConflict() {
        return failure(ErrorCode.DATA_CONFLICT);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGeneric(Exception ex) {
        log.error("Lỗi khi xử lý yêu cầu", ex);
        return failure(ErrorCode.INTERNAL_SERVER_ERROR);
    }

    private ResponseEntity<ApiResponse<Void>> failure(ErrorCode error) {
        return ResponseEntity.status(error.status()).contentType(MediaType.APPLICATION_JSON).body(ApiResponse.fail(error));
    }
}
