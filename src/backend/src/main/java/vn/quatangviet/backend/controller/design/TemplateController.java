package vn.quatangviet.backend.controller.design;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.design.CardTemplateResponse;
import vn.quatangviet.backend.service.design.TemplateService;

import java.util.List;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/templates", produces = MediaType.APPLICATION_JSON_VALUE)
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class TemplateController {

    private final TemplateService templateService;

    public TemplateController(TemplateService templateService) {
        this.templateService = templateService;
    }

    @Operation(tags = "Canvas Studio và Mã QR", summary = "Lấy danh sách mẫu thiệp",
        description = "Trả về các mẫu thiệp đang hiển thị, hỗ trợ lọc theo dịp lễ và gói Premium.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách mẫu thiệp thành công", useReturnTypeSchema = true)
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<CardTemplateResponse>> listTemplates(
            @RequestParam(required = false) String dipLe,
            @RequestParam(required = false) Boolean goiPremium) {
        return ok(templateService.listTemplates(dipLe, goiPremium), "Đã tải danh sách mẫu thiệp");
    }
}
