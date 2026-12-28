package vn.quatangviet.backend.controller.marketing;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.marketing.VoucherValidateRequest;
import vn.quatangviet.backend.model.dto.marketing.VoucherValidateResponse;
import vn.quatangviet.backend.service.marketing.VoucherService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/vouchers", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class VoucherController {

    private final VoucherService voucherService;

    public VoucherController(VoucherService voucherService) {
        this.voucherService = voucherService;
    }

    @Operation(tags = "Tiếp thị và Nhắc lịch", summary = "Kiểm tra mã giảm giá",
        description = "Kiểm tra mã theo tiền tạm tính. Chỉ giữ lượt dùng khi tạo đơn thành công.")
    @ApiResponse(responseCode = "200", description = "Mã giảm giá hợp lệ", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Xem lý do tại error.fields.maCode hoặc error.fields.tamTinh")
    @PostMapping("/validate")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<VoucherValidateResponse> validateVoucher(
            @Valid @RequestBody VoucherValidateRequest request) {
        return ok(voucherService.validateVoucher(request), "Mã giảm giá hợp lệ");
    }
}
