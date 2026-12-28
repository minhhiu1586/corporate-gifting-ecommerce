package vn.quatangviet.backend.controller.common;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.common.HealthStatusResponse;

import java.time.Instant;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/health", produces = MediaType.APPLICATION_JSON_VALUE)
public class HealthController {

    @Operation(tags = "Hệ thống", summary = "Kiểm tra trạng thái dịch vụ",
        description = "Endpoint công khai phục vụ giám sát và kiểm tra tình trạng sống của Backend khi triển khai.")
    @ApiResponse(responseCode = "200", description = "Dịch vụ đang hoạt động bình thường", useReturnTypeSchema = true)
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<HealthStatusResponse> checkHealth() {
        return ok(new HealthStatusResponse("UP", "quatangviet-backend", Instant.now()), "Hệ thống đang hoạt động");
    }
}
