package vn.quatangviet.backend.controller.marketing;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.marketing.AvailableVoucherResponse;
import vn.quatangviet.backend.model.dto.marketing.VoucherValidateRequest;
import vn.quatangviet.backend.model.dto.marketing.VoucherValidateResponse;
import vn.quatangviet.backend.service.marketing.VoucherService;
import vn.quatangviet.backend.service.order.CartService;

import java.util.List;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/vouchers", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class VoucherController {

    private final VoucherService voucherService;
    private final CartService cartService;

    public VoucherController(VoucherService voucherService, CartService cartService) {
        this.voucherService = voucherService;
        this.cartService = cartService;
    }

    @Operation(tags = "Tiếp thị và Nhắc lịch", summary = "Danh sách mã giảm giá đang hiệu lực",
        description = "Trả về các mã giảm giá còn hiệu lực và còn lượt dùng để khách chọn nhanh khi thanh toán.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách mã giảm giá thành công", useReturnTypeSchema = true)
    @GetMapping("/available")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<AvailableVoucherResponse>> listAvailableVouchers() {
        return ok(voucherService.listAvailableVouchers(), "Đã tải danh sách mã giảm giá");
    }

    @Operation(tags = "Tiếp thị và Nhắc lịch", summary = "Kiểm tra mã giảm giá",
        description = "Xét tiền hàng trong giỏ sau chiết khấu số lượng, chưa tính Premium và phí giao hàng. Chưa giữ lượt dùng.")
    @ApiResponse(responseCode = "200", description = "Mã giảm giá hợp lệ", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Giỏ trống (CART_EMPTY) hoặc mã chưa hợp lệ (error.fields.maCode)")
    @PostMapping("/validate")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<VoucherValidateResponse> validateVoucher(
            @Valid @RequestBody VoucherValidateRequest request, Authentication authentication) {
        var cart = cartService.getCart((Long) authentication.getPrincipal());
        return ok(voucherService.validateVoucher(request.maCode(), cart), "Mã giảm giá hợp lệ");
    }
}
