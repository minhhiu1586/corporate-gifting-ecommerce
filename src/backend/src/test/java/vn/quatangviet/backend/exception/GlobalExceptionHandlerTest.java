package vn.quatangviet.backend.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import vn.quatangviet.backend.model.dto.common.ApiResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void stockConflict_keepsAvailableQuantityInResponse() {
        String message = "Bạn chỉ có thể thêm 3 hộp nữa";
        var response = handler.handleAppException(new AppException(ErrorCode.OUT_OF_STOCK, message));

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        assertEquals("OUT_OF_STOCK", response.getBody().error().code());
        assertEquals(message, response.getBody().error().message());
    }

    @Test
    void handleUploadErrors_maxSizeExceeded_returnsBadRequestInvalidUploadFile() {
        ResponseEntity<ApiResponse<Void>> response = handler.handleUploadErrors();

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertNotNull(response.getBody());
        assertFalse(response.getBody().success());
        assertEquals("INVALID_UPLOAD_FILE", response.getBody().error().code());
        assertNotNull(new MaxUploadSizeExceededException(5_242_880L));
        assertNotNull(new MissingServletRequestPartException("file"));
    }

    @Test
    void handleTypeMismatch_invalidPathOrQueryType_returnsValidationError() {
        MethodArgumentTypeMismatchException ex = new MethodArgumentTypeMismatchException(
                "abc", Long.class, "id", null, new NumberFormatException("abc"));

        ResponseEntity<ApiResponse<Void>> response = handler.handleTypeMismatch(ex);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("VALIDATION_ERROR", response.getBody().error().code());
        assertEquals("Vui lòng kiểm tra lại giá trị đã nhập", response.getBody().error().fields().get("id"));
    }

    @Test
    void handleMissingParam_missingQueryParam_returnsValidationError() {
        MissingServletRequestParameterException ex = new MissingServletRequestParameterException("folder", "String");

        ResponseEntity<ApiResponse<Void>> response = handler.handleMissingParam(ex);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("VALIDATION_ERROR", response.getBody().error().code());
        assertEquals("Vui lòng bổ sung thông tin còn thiếu", response.getBody().error().fields().get("folder"));
    }
}
