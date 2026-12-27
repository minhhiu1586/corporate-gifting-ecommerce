package vn.quatangviet.backend.controller.marketing;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.marketing.SavedEventCreateRequest;
import vn.quatangviet.backend.model.dto.marketing.SavedEventCreateResponse;
import vn.quatangviet.backend.model.dto.marketing.SavedEventResponse;
import vn.quatangviet.backend.model.dto.order.DeleteResponse;
import vn.quatangviet.backend.service.marketing.SavedEventService;

import java.util.List;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/saved-events", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class SavedEventController {

    private final SavedEventService savedEventService;

    public SavedEventController(SavedEventService savedEventService) {
        this.savedEventService = savedEventService;
    }

    @Operation(tags = "Tiếp thị và Nhắc lịch", summary = "Xem danh sách sự kiện đã lưu",
        description = "Trả danh sách lịch sự kiện cá nhân hoặc doanh nghiệp để nhận email nhắc trước hạn.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách sự kiện thành công", useReturnTypeSchema = true)
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<SavedEventResponse>> listEvents(
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(savedEventService.listUserEvents(userId), "Đã tải danh sách sự kiện");
    }

    @Operation(tags = "Tiếp thị và Nhắc lịch", summary = "Lưu sự kiện mới cần nhắc lịch",
        description = "Thêm ngày kỷ niệm, sinh nhật đối tác hoặc dịp lễ để hệ thống gửi email nhắc tự động.")
    @ApiResponse(responseCode = "201", description = "Lưu sự kiện thành công", useReturnTypeSchema = true)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<SavedEventCreateResponse> createEvent(
            @Valid @RequestBody SavedEventCreateRequest request,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(savedEventService.createEvent(userId, request), "Đã lưu sự kiện mới");
    }

    @Operation(tags = "Tiếp thị và Nhắc lịch", summary = "Xóa sự kiện đã lưu",
        description = "Xóa sự kiện thuộc tài khoản người dùng hiện tại.")
    @ApiResponse(responseCode = "200", description = "Xóa sự kiện thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @DeleteMapping("/{id}")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<DeleteResponse> deleteEvent(
            @PathVariable Long id,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(savedEventService.deleteEvent(userId, id), "Đã xóa sự kiện");
    }
}
