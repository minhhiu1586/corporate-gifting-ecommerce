package vn.quatangviet.backend.controller.analytics;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.analytics.EventTrackRequest;
import vn.quatangviet.backend.model.dto.analytics.EventTrackResponse;
import vn.quatangviet.backend.service.analytics.EventTrackingService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/events", produces = MediaType.APPLICATION_JSON_VALUE)
public class EventTrackingController {
    private final EventTrackingService tracking;

    public EventTrackingController(EventTrackingService tracking) { this.tracking = tracking; }

    @Operation(tags = "Phân tích hành vi", summary = "API-31: Ghi nhận hành vi và nguồn UTM",
            description = "Public cho hành vi thông thường. Purchase cần Bearer của chủ đơn và thanh toán hợp lệ. "
                    + "Đơn gửi purchase lặp được ghi một lần. Không nhận người dùng, IP hoặc thời gian từ body.")
    @ApiResponse(responseCode = "201", description = "Đã ghi nhận, hoặc purchase đã được ghi trước đó", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Dữ liệu hoặc phiên không hợp lệ")
    @ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
    @ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @ApiResponse(responseCode = "429", description = "Vượt giới hạn ghi log, vui lòng thử lại sau")
    @PostMapping("/track")
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<EventTrackResponse> track(
            @Valid @RequestBody EventTrackRequest request, Authentication authentication,
            HttpServletRequest httpRequest) {
        Long userId = authentication != null && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken)
                && authentication.getPrincipal() instanceof Long id ? id : null;
        return ok(tracking.track(request, userId, httpRequest.getRemoteAddr(),
                httpRequest.getHeader("User-Agent")), "Đã ghi nhận sự kiện hành vi");
    }
}
