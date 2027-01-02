package vn.quatangviet.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherCreateRequest;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherItemResponse;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherResponse;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherStatusRequest;
import vn.quatangviet.backend.security.ClientIpResolver;
import vn.quatangviet.backend.service.marketing.VoucherService;

import java.util.List;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/admin/vouchers", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasRole('ADMIN')")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class AdminVoucherController {

    private final VoucherService voucherService;
    private final ClientIpResolver clientIpResolver;

    public AdminVoucherController(VoucherService voucherService, ClientIpResolver clientIpResolver) {
        this.voucherService = voucherService;
        this.clientIpResolver = clientIpResolver;
    }

    @Operation(tags = "Quản trị", summary = "Danh sách mã giảm giá",
        description = "Trả về toàn bộ mã giảm giá kèm số lượt đã dùng và trạng thái để quản trị viên theo dõi.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách mã giảm giá thành công", useReturnTypeSchema = true)
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<AdminVoucherItemResponse>> listVouchers() {
        return ok(voucherService.listAdminVouchers(), "Đã tải danh sách mã giảm giá");
    }

    @Operation(tags = "Quản trị", summary = "Tạo mã giảm giá mới",
        description = "Tạo voucher theo phần trăm hoặc số tiền cố định và ghi nhật ký quản trị.")
    @ApiResponse(responseCode = "201", description = "Tạo mã giảm giá thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Kiểm tra mức giảm và thời hạn áp dụng")
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @ApiResponse(responseCode = "409", description = "Mã giảm giá này đã tồn tại")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<AdminVoucherResponse> createVoucher(
            @Valid @RequestBody AdminVoucherCreateRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        Long adminId = (Long) authentication.getPrincipal();
        AdminVoucherResponse response = voucherService.createVoucher(
                request, adminId, clientIpResolver.resolve(httpRequest));
        return ok(response, "Đã tạo mã giảm giá mới");
    }

    @Operation(tags = "Quản trị", summary = "Bật hoặc tắt mã giảm giá",
        description = "Cập nhật trạng thái hoạt động của mã giảm giá và ghi nhật ký quản trị.")
    @ApiResponse(responseCode = "200", description = "Cập nhật trạng thái mã giảm giá thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Không tìm thấy mã giảm giá")
    @PatchMapping("/{id}/status")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<AdminVoucherItemResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody AdminVoucherStatusRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        Long adminId = (Long) authentication.getPrincipal();
        AdminVoucherItemResponse response = voucherService.updateVoucherStatus(
                id, request.trangThai(), adminId, clientIpResolver.resolve(httpRequest));
        return ok(response, request.trangThai() ? "Đã mở lại mã giảm giá" : "Đã tắt mã giảm giá");
    }
}
