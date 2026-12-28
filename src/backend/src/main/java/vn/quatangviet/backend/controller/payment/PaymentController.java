package vn.quatangviet.backend.controller.payment;

import com.fasterxml.jackson.databind.JsonNode;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.payment.PayOsCreateRequest;
import vn.quatangviet.backend.model.dto.payment.PayOsCreateResponse;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookResponse;
import vn.quatangviet.backend.security.ClientIpResolver;
import vn.quatangviet.backend.service.payment.PaymentService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/payments/payos", produces = MediaType.APPLICATION_JSON_VALUE)
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class PaymentController {

    private final PaymentService paymentService;
    private final ClientIpResolver clientIpResolver;
    private final boolean requirePayOsV2;

    public PaymentController(PaymentService paymentService, ClientIpResolver clientIpResolver, Environment env) {
        this.requirePayOsV2 = env.matchesProfiles("prod");
        this.paymentService = paymentService;
        this.clientIpResolver = clientIpResolver;
    }

    @Operation(tags = "Đơn hàng và Thanh toán", summary = "Tạo liên kết và mã VietQR PayOS",
        description = "Tạo mã VietQR trong 15 phút từ lúc đặt hàng. Tạo lại mã không kéo dài thời hạn.")
    @SecurityRequirement(name = "BearerAuth")
    @ApiResponse(responseCode = "201", description = "Tạo mã VietQR thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Đơn đã hết hạn hoặc không còn chờ thanh toán")
    @ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
    @ApiResponse(responseCode = "503", description = "Tạm thời chưa thể thanh toán")
    @PostMapping("/create")
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<PayOsCreateResponse> createPayment(
            @Valid @RequestBody PayOsCreateRequest request,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(paymentService.createPayOsPayment(userId, request.soDonHang()), "Đã tạo mã thanh toán VietQR");
    }

    @Operation(tags = "Đơn hàng và Thanh toán", summary = "Webhook xác nhận thanh toán PayOS",
        description = "Xác minh chữ ký và số tiền. Chỉ đơn chờ thanh toán được chuyển sang paid. Khoản tiền đến sau khi hủy được ghi nhận để hoàn thủ công.")
    @ApiResponse(responseCode = "200", description = "Đã xử lý thông báo thanh toán", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "503", description = "Chưa cấu hình dịch vụ thanh toán")
    @PostMapping("/webhook")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<PayOsWebhookResponse> handleWebhook(
            @RequestBody JsonNode request,
            HttpServletRequest httpRequest) {
        if (requirePayOsV2 && !request.path("data").isObject()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }
        PayOsWebhookResponse response = paymentService.handlePayOsWebhookPayload(
                request, clientIpResolver.resolve(httpRequest));
        return ok(response, "Đã xử lý webhook thanh toán");
    }
}
