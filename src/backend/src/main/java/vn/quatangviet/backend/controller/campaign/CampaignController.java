package vn.quatangviet.backend.controller.campaign;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.campaign.ActiveCampaignResponse;
import vn.quatangviet.backend.model.dto.campaign.CampaignDetailResponse;
import vn.quatangviet.backend.service.campaign.CampaignService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/campaigns", produces = MediaType.APPLICATION_JSON_VALUE)
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class CampaignController {

    private final CampaignService campaignService;

    public CampaignController(CampaignService campaignService) {
        this.campaignService = campaignService;
    }

    @Operation(tags = "Chiến dịch mùa vụ", summary = "Lấy chiến dịch mùa vụ đang kích hoạt",
        description = "Trả về cấu hình giao diện, hiệu ứng động và banner của chiến dịch hiện tại.")
    @ApiResponse(responseCode = "200", description = "Tải chiến dịch đang kích hoạt thành công", useReturnTypeSchema = true)
    @GetMapping("/active")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<ActiveCampaignResponse> getActiveCampaign() {
        return ok(campaignService.getActiveCampaign(), "Đã tải chiến dịch hiện tại");
    }

    @Operation(tags = "Chiến dịch mùa vụ", summary = "Xem chi tiết chiến dịch theo slug",
        description = "Trả về thông tin chiến dịch, danh sách hộp quà theo dịp lễ và các mã giảm giá đi kèm.")
    @ApiResponse(responseCode = "200", description = "Tải chi tiết chiến dịch thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @GetMapping("/{slug}")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<CampaignDetailResponse> getCampaignDetail(
            @PathVariable String slug) {
        return ok(campaignService.getCampaignBySlug(slug), "Đã tải chi tiết chiến dịch");
    }
}
