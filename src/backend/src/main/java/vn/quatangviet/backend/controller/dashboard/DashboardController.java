package vn.quatangviet.backend.controller.dashboard;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.quatangviet.backend.model.dto.common.ApiResponse;
import vn.quatangviet.backend.model.dto.dashboard.DashboardData.*;
import vn.quatangviet.backend.model.dto.dashboard.DashboardFilter;
import vn.quatangviet.backend.service.dashboard.DashboardService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/admin/dashboard")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name="BearerAuth")
public class DashboardController {
    private final DashboardService service;
    public DashboardController(DashboardService service) { this.service=service; }

    @GetMapping("/overview")
    @Operation(summary="API-34 — KPI đơn quà, hành vi, QR và thành viên")
    public ApiResponse<Overview> overview(
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required=false) String dipLe,@RequestParam(required=false) String utmSource,
            @RequestParam(required=false) Long nhomCombo,@RequestParam(required=false) String tinhThanh) {
        return ApiResponse.ok(service.overview(new DashboardFilter(from,to,dipLe,utmSource,nhomCombo,tinhThanh)));
    }

    @GetMapping("/charts")
    @Operation(summary="API-35 — Biểu đồ, bộ lọc và xem chi tiết đơn (không trả thông tin người nhận)")
    public ApiResponse<Charts> charts(
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required=false) String dipLe,@RequestParam(required=false) String utmSource,
            @RequestParam(required=false) Long nhomCombo,@RequestParam(required=false) String tinhThanh,
            @RequestParam(defaultValue="1") int page,@RequestParam(defaultValue="10") int limit) {
        return ApiResponse.ok(service.charts(new DashboardFilter(from,to,dipLe,utmSource,nhomCombo,tinhThanh),page,limit));
    }

    @GetMapping("/security-monitor")
    @Operation(summary="API-36 — Giám sát theo ngày/mức độ, loại bỏ nội dung nhạy cảm khỏi log trả về")
    public ApiResponse<Security> security(
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required=false) String mucDo) {
        return ApiResponse.ok(service.security(new DashboardFilter(from,to,null,null,null,null),mucDo));
    }
}
