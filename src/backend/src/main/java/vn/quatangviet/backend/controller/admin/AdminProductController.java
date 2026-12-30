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
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.catalog.AdminProductCreateRequest;
import vn.quatangviet.backend.model.dto.catalog.AdminProductResponse;
import vn.quatangviet.backend.model.dto.catalog.AdminProductUpdateRequest;
import vn.quatangviet.backend.security.ClientIpResolver;
import vn.quatangviet.backend.service.catalog.AdminProductService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/admin/products", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasRole('ADMIN')")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
@ApiResponse(responseCode = "400", description = "Kiểm tra thông tin hộp quà và bậc chiết khấu")
@ApiResponse(responseCode = "409", description = "Mã sản phẩm hoặc đường dẫn đã tồn tại")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class AdminProductController {

    private final AdminProductService adminProductService;
    private final ClientIpResolver clientIpResolver;

    public AdminProductController(
            AdminProductService adminProductService,
            ClientIpResolver clientIpResolver) {
        this.adminProductService = adminProductService;
        this.clientIpResolver = clientIpResolver;
    }

    @Operation(tags = "Quản trị", summary = "Tạo hộp quà mới",
        description = "Bỏ qua chietKhauSoLuong hoặc gửi null để giảm 5% từ 10 hộp, 10% từ 30 hộp và 15% từ 100 hộp. "
                + "Gửi [] để tắt chiết khấu hoặc gửi danh sách riêng thay cho các mức mặc định. "
                + "doiTuongNhan là danh sách mã nhóm người nhận, mặc định rỗng.")
    @ApiResponse(responseCode = "201", description = "Tạo hộp quà thành công", useReturnTypeSchema = true)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<AdminProductResponse> createProduct(
            @Valid @RequestBody AdminProductCreateRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        Long adminId = (Long) authentication.getPrincipal();
        AdminProductResponse response = adminProductService.createProduct(
                request, adminId, clientIpResolver.resolve(httpRequest));
        return ok(response, "Đã tạo hộp quà mới");
    }

    @Operation(tags = "Quản trị", summary = "Cập nhật thông tin hộp quà",
        description = "Bỏ qua chietKhauSoLuong hoặc gửi null để giữ các mức hiện tại. "
                + "Gửi [] để tắt chiết khấu hoặc gửi danh sách mới thay toàn bộ các mức cũ. "
                + "Bỏ qua doiTuongNhan hoặc gửi null để giữ nhãn, gửi [] để xóa hết nhãn.")
    @ApiResponse(responseCode = "200", description = "Cập nhật hộp quà thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @PatchMapping("/{id}")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<AdminProductResponse> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody AdminProductUpdateRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        Long adminId = (Long) authentication.getPrincipal();
        AdminProductResponse response = adminProductService.updateProduct(
                id, request, adminId, clientIpResolver.resolve(httpRequest));
        return ok(response, "Đã cập nhật hộp quà");
    }
}
