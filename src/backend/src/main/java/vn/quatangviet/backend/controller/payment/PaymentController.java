package vn.quatangviet.backend.controller.payment;

import com.fasterxml.jackson.databind.JsonNode;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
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

    public PaymentController(PaymentService paymentService, ClientIpResolver clientIpResolver) {
        this.paymentService = paymentService;
        this.clientIpResolver = clientIpResolver;
    }

    @Operation(tags = "Đơn hàng và Thanh toán", summary = "Tạo liên kết và mã VietQR PayOS",
        description = "Khởi tạo giao dịch thanh toán VietQR động cho đơn hàng ở trạng thái pending.")
    @SecurityRequirement(name = "BearerAuth")
    @ApiResponse(responseCode = "201", description = "Tạo mã VietQR thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
    @PostMapping("/create")
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<PayOsCreateResponse> createPayment(
            @Valid @RequestBody PayOsCreateRequest request,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(paymentService.createPayOsPayment(userId, request.soDonHang()), "Đã tạo mã thanh toán VietQR");
    }

    @Operation(tags = "Đơn hàng và Thanh toán", summary = "Webhook xác nhận thanh toán PayOS",
        description = "Hỗ trợ cả payload webhook chuẩn PayOS v2 (code/data/signature) và định dạng kiểm thử cục bộ; xác thực HMAC-SHA256, đối chiếu số tiền, chuyển đơn sang paid và kích hoạt mã QR lời chúc.")
    @ApiResponse(responseCode = "200", description = "Xác nhận thanh toán thành công", useReturnTypeSchema = true)
    @PostMapping("/webhook")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<PayOsWebhookResponse> handleWebhook(
            @RequestBody JsonNode request,
            HttpServletRequest httpRequest) {
        PayOsWebhookResponse response = paymentService.handlePayOsWebhookPayload(
                request, clientIpResolver.resolve(httpRequest));
        return ok(response, "Đã xử lý webhook thanh toán");
    }
}
