package vn.quatangviet.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.order.AdminOrderPageResult;
import vn.quatangviet.backend.model.dto.order.AdminOrderStatusRequest;
import vn.quatangviet.backend.model.dto.order.AdminOrderStatusResponse;
import vn.quatangviet.backend.model.dto.order.AdminOrderSummaryResponse;
import vn.quatangviet.backend.model.dto.order.OrderDetailResponse;
import vn.quatangviet.backend.security.ClientIpResolver;
import vn.quatangviet.backend.service.order.AdminOrderService;
import vn.quatangviet.backend.service.order.OrderQueryService;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/admin/orders", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasRole('ADMIN')")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class AdminOrderController {

    private final AdminOrderService adminOrderService;
    private final OrderQueryService orderQueryService;
    private final ClientIpResolver clientIpResolver;

    public AdminOrderController(
            AdminOrderService adminOrderService,
            OrderQueryService orderQueryService,
            ClientIpResolver clientIpResolver) {
        this.adminOrderService = adminOrderService;
        this.orderQueryService = orderQueryService;
        this.clientIpResolver = clientIpResolver;
    }

    @Operation(tags = "Quản trị", summary = "Quản lý danh sách đơn hàng",
        description = "Lọc đơn hàng theo trạng thái, từ khóa và khoảng ngày dành cho quản trị viên.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách đơn hàng thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Kiểm tra trạng thái hoặc khoảng ngày đã chọn")
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<Map<String, List<AdminOrderSummaryResponse>>> listOrders(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false, defaultValue = "1") Integer page,
            @RequestParam(required = false, defaultValue = "12") Integer limit) {
        AdminOrderPageResult result = adminOrderService.listOrders(status, q, from, to, page, limit);
        return ok(Map.of("items", result.items()), result.meta());
    }

    @Operation(tags = "Quản trị", summary = "Xem chi tiết đơn hàng",
        description = "Trả về đầy đủ danh sách hộp quà, địa chỉ giao hàng, thông tin thanh toán và lý do hủy của đơn hàng.")
    @ApiResponse(responseCode = "200", description = "Tải chi tiết đơn hàng thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @GetMapping("/{code}")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<OrderDetailResponse> getOrderDetail(
            @PathVariable String code) {
        return ok(orderQueryService.getAdminOrderDetail(code), "Tải chi tiết đơn hàng thành công");
    }

    @Operation(tags = "Quản trị", summary = "Cập nhật trạng thái xử lý đơn hàng",
        description = "Chuyển đơn theo vòng đời paid -> preparing -> shipping -> delivered và ghi nhật ký quản trị.")
    @ApiResponse(responseCode = "200", description = "Cập nhật trạng thái đơn hàng thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Đơn chưa thể chuyển sang trạng thái đã chọn")
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @PatchMapping("/{code}/status")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<AdminOrderStatusResponse> updateStatus(
            @PathVariable String code,
            @Valid @RequestBody AdminOrderStatusRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        Long adminId = (Long) authentication.getPrincipal();
        AdminOrderStatusResponse response = adminOrderService.updateStatus(
                code, request, adminId, clientIpResolver.resolve(httpRequest));
        return ok(response, "Đã cập nhật trạng thái đơn hàng");
    }
}
