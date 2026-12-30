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
import vn.quatangviet.backend.model.dto.campaign.ActiveCampaignResponse;
import vn.quatangviet.backend.model.dto.campaign.AdminCampaignCreateRequest;
import vn.quatangviet.backend.model.dto.campaign.AdminCampaignResponse;
import vn.quatangviet.backend.model.dto.campaign.CampaignActivationResponse;
import vn.quatangviet.backend.security.ClientIpResolver;
import vn.quatangviet.backend.service.campaign.AdminCampaignService;

import java.util.List;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/admin/campaigns", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasRole('ADMIN')")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class AdminCampaignController {

    private final AdminCampaignService adminCampaignService;
    private final ClientIpResolver clientIpResolver;

    public AdminCampaignController(
            AdminCampaignService adminCampaignService,
            ClientIpResolver clientIpResolver) {
        this.adminCampaignService = adminCampaignService;
        this.clientIpResolver = clientIpResolver;
    }

    @Operation(tags = "Quản trị", summary = "Xem danh sách chiến dịch mùa vụ",
        description = "Liệt kê toàn bộ chiến dịch mùa vụ để quản trị viên theo dõi và chọn kích hoạt.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách chiến dịch thành công", useReturnTypeSchema = true)
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<ActiveCampaignResponse>> listCampaigns() {
        return ok(adminCampaignService.listCampaigns(), "Đã tải danh sách chiến dịch");
    }

    @Operation(tags = "Quản trị", summary = "Tạo chiến dịch mùa vụ mới",
        description = "Thêm chiến dịch mùa vụ với giao diện, hiệu ứng động và ghi nhật ký quản trị.")
    @ApiResponse(responseCode = "201", description = "Tạo chiến dịch thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Kiểm tra thời gian và đường dẫn chiến dịch")
    @ApiResponse(responseCode = "409", description = "Đường dẫn này đã được sử dụng")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<AdminCampaignResponse> createCampaign(
            @Valid @RequestBody AdminCampaignCreateRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        Long adminId = (Long) authentication.getPrincipal();
        AdminCampaignResponse response = adminCampaignService.createCampaign(
                request, adminId, clientIpResolver.resolve(httpRequest));
        return ok(response, "Đã tạo chiến dịch mới");
    }

    @Operation(tags = "Quản trị", summary = "Kích hoạt chiến dịch mùa vụ",
        description = "Bật giao diện mùa vụ cho chiến dịch được chọn và tắt các chiến dịch đang bật khác.")
    @ApiResponse(responseCode = "200", description = "Kích hoạt chiến dịch thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @PatchMapping("/{id}/activate")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<CampaignActivationResponse> activateCampaign(
            @PathVariable Long id,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        Long adminId = (Long) authentication.getPrincipal();
        CampaignActivationResponse response = adminCampaignService.activateCampaign(
                id, adminId, clientIpResolver.resolve(httpRequest));
        return ok(response, "Đã kích hoạt chiến dịch mùa vụ");
    }
}
