package vn.quatangviet.backend.controller.design;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.design.DesignCreateRequest;
import vn.quatangviet.backend.model.dto.design.DesignCreateResponse;
import vn.quatangviet.backend.model.dto.design.DesignSummaryResponse;
import vn.quatangviet.backend.service.design.DesignService;

import java.util.List;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/designs", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class DesignController {

    private final DesignService designService;

    public DesignController(DesignService designService) {
        this.designService = designService;
    }

    @Operation(tags = "Canvas Studio và Mã QR", summary = "Xem danh sách thiết kế đã lưu",
        description = "Trả danh sách thiết kế thiệp và hộp quà cá nhân hóa của tài khoản đang đăng nhập.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách thiết kế thành công", useReturnTypeSchema = true)
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<DesignSummaryResponse>> listMyDesigns(
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(designService.listUserDesigns(userId), "Đã tải danh sách thiết kế");
    }

    @Operation(tags = "Canvas Studio và Mã QR", summary = "Lưu thiết kế thiệp",
        description = "Chỉ tạo QR khi có lời chúc hoặc liên kết video HTTPS hợp lệ. "
                + "Nhạc nền cần có lời chúc hoặc video. Phụ phí mỗi hộp đã xét gói thành viên. Giỏ hàng xét thêm ngưỡng miễn phí.")
    @ApiResponse(responseCode = "201", description = "Đã lưu thiết kế thiệp", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Thông tin chưa hợp lệ hoặc hộp quà không hỗ trợ cá nhân hóa")
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<DesignCreateResponse> createDesign(
            @Valid @RequestBody DesignCreateRequest request,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        var design = designService.createDesign(request, userId);
        return ok(design, design.maQrDuyNhat() == null ? "Đã lưu thiết kế thiệp" : "Đã lưu thiết kế và tạo mã QR");
    }
}
