package vn.quatangviet.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.marketing.ReminderRunResponse;
import vn.quatangviet.backend.service.marketing.ReminderSchedulerService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/admin/reminders", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasRole('ADMIN')")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class AdminReminderController {

    private final ReminderSchedulerService reminderScheduler;

    public AdminReminderController(ReminderSchedulerService reminderScheduler) {
        this.reminderScheduler = reminderScheduler;
    }

    @Operation(tags = "Quản trị", summary = "Chạy ngay tác vụ gửi email nhắc lịch và giỏ bỏ quên",
        description = "Kích hoạt ngay tác vụ Brevo để kiểm thử gửi email nhắc sự kiện và giỏ hàng bỏ quên >24h.")
    @ApiResponse(responseCode = "200", description = "Chạy tác vụ gửi email thành công", useReturnTypeSchema = true)
    @PostMapping("/run")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<ReminderRunResponse> runRemindersNow() {
        return ok(reminderScheduler.runAllNow(), "Đã chạy tác vụ gửi email nhắc lịch");
    }
}
