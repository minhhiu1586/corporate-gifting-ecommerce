package vn.quatangviet.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.auth.AdminUserItemResponse;
import vn.quatangviet.backend.model.dto.auth.AdminUserStatusRequest;
import vn.quatangviet.backend.security.ClientIpResolver;
import vn.quatangviet.backend.service.auth.AdminUserService;

import java.util.List;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/admin/users", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasRole('ADMIN')")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class AdminUserController {

    private final AdminUserService adminUserService;
    private final ClientIpResolver clientIpResolver;

    public AdminUserController(AdminUserService adminUserService, ClientIpResolver clientIpResolver) {
        this.adminUserService = adminUserService;
        this.clientIpResolver = clientIpResolver;
    }

    @Operation(tags = "Quản trị", summary = "Danh sách tài khoản",
        description = "Trả về danh sách tài khoản khách hàng, doanh nghiệp và quản trị viên.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách tài khoản thành công", useReturnTypeSchema = true)
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<AdminUserItemResponse>> listUsers() {
        return ok(adminUserService.listUsers(), "Đã tải danh sách tài khoản");
    }

    @Operation(tags = "Quản trị", summary = "Khóa hoặc mở khóa tài khoản",
        description = "Cập nhật trạng thái ACTIVE hoặc LOCKED và ghi nhật ký quản trị.")
    @ApiResponse(responseCode = "200", description = "Cập nhật trạng thái tài khoản thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Không thể tự khóa tài khoản đang đăng nhập")
    @PatchMapping("/{id}/status")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<AdminUserItemResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody AdminUserStatusRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        Long adminId = (Long) authentication.getPrincipal();
        AdminUserItemResponse response = adminUserService.updateStatus(
                id, request.trangThai(), adminId, clientIpResolver.resolve(httpRequest));
        boolean unlocked = "ACTIVE".equalsIgnoreCase(response.trangThai());
        return ok(response, unlocked ? "Đã mở khóa tài khoản" : "Đã khóa tài khoản");
    }
}
