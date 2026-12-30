package vn.quatangviet.backend.controller.order;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.order.OrderCancelRequest;
import vn.quatangviet.backend.model.dto.order.OrderCancelResponse;
import vn.quatangviet.backend.model.dto.order.OrderCreateRequest;
import vn.quatangviet.backend.model.dto.order.OrderCreateResponse;
import vn.quatangviet.backend.model.dto.order.OrderDetailResponse;
import vn.quatangviet.backend.model.dto.order.OrderListResponse;
import vn.quatangviet.backend.model.dto.order.OrderPageResult;
import vn.quatangviet.backend.security.ClientIpResolver;
import vn.quatangviet.backend.service.order.OrderCancellationService;
import vn.quatangviet.backend.service.order.OrderQueryService;
import vn.quatangviet.backend.service.order.OrderService;
import vn.quatangviet.backend.service.payment.InvoicePdfService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/orders", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class OrderController {

    private final OrderService orderService;
    private final OrderQueryService orderQueryService;
    private final OrderCancellationService cancellations;
    private final InvoicePdfService invoicePdfService;
    private final ClientIpResolver clientIpResolver;

    public OrderController(
            OrderService orderService,
            OrderQueryService orderQueryService,
            OrderCancellationService cancellations,
            InvoicePdfService invoicePdfService,
            ClientIpResolver clientIpResolver) {
        this.orderService = orderService;
        this.orderQueryService = orderQueryService;
        this.cancellations = cancellations;
        this.invoicePdfService = invoicePdfService;
        this.clientIpResolver = clientIpResolver;
    }

    @Operation(tags = "Đơn hàng và Thanh toán", summary = "Tạo đơn hàng nhiều địa chỉ",
        description = "Mỗi điểm giao cần soHopGiao. Khi có nhiều dòng giỏ và nhiều điểm, gửi thêm phanBo "
                + "gồm maMucGioHang và soLuong ở từng điểm. Nếu chỉ có một dòng hoặc một điểm, có thể bỏ qua phanBo.")
    @ApiResponse(responseCode = "201", description = "Tạo đơn hàng thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Kiểm tra giỏ hàng, thiết kế, điểm giao, hóa đơn và mã giảm giá")
    @ApiResponse(responseCode = "404", description = "Không tìm thấy hộp quà hoặc thiết kế của bạn")
    @ApiResponse(responseCode = "409", description = "Tổng tiền thay đổi (ORDER_TOTAL_CHANGED), không đủ hàng hoặc hộp quà đã ngừng bán")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<OrderCreateResponse> createOrder(
            @Valid @RequestBody OrderCreateRequest request,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(orderService.createOrder(userId, request), "Đã tạo đơn hàng thành công");
    }

    @Operation(tags = "Đơn hàng và Thanh toán", summary = "Xem danh sách đơn hàng của tôi",
        description = "Lấy lịch sử đơn hàng của người dùng hiện tại, hỗ trợ lọc theo trạng thái và phân trang.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách đơn hàng thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Bộ lọc đơn hàng không hợp lệ")
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<OrderListResponse> listOrders(
            @RequestParam(required = false) String status,
            @RequestParam(required = false, defaultValue = "1") Integer page,
            @RequestParam(required = false, defaultValue = "12") Integer limit,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        OrderPageResult result = orderQueryService.listUserOrders(userId, status, page, limit);
        return ok(result.data(), result.meta());
    }

    @Operation(tags = "Đơn hàng và Thanh toán", summary = "Xem chi tiết đơn hàng",
        description = "Đối chiếu shipments[].phanBo[].maDongDon với items[].maDongDon. "
                + "Danh sách trống nghĩa là đơn cũ chưa lưu cách chia. Xem QR từng dòng tại items[].qrLoiChuc. "
                + "Trường này là null nếu dòng hàng không có mã QR.")
    @ApiResponse(responseCode = "200", description = "Tải chi tiết đơn hàng thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @GetMapping("/{code}")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<OrderDetailResponse> getOrderDetail(
            @PathVariable String code,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(orderQueryService.getOrderDetail(userId, code), "Đã tải chi tiết đơn hàng");
    }

    @Operation(tags = "Đơn hàng và Thanh toán", summary = "Hủy đơn hàng",
        description = "Cho phép khách tự hủy khi đơn ở trạng thái pending hoặc paid, khóa hủy khi đã sang preparing.")
    @ApiResponse(responseCode = "200", description = "Hủy đơn hàng thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Kiểm tra lý do hủy hoặc trạng thái đơn hàng")
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
    @PostMapping("/{code}/cancel")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<OrderCancelResponse> cancelOrder(
            @PathVariable String code,
            @Valid @RequestBody OrderCancelRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        Long userId = (Long) authentication.getPrincipal();
        String clientIp = clientIpResolver.resolve(httpRequest);
        return ok(cancellations.cancelOrder(userId, code, request, clientIp), "Đã hủy đơn hàng");
    }

    @Operation(tags = "Đơn hàng và Thanh toán", summary = "Tải hóa đơn PDF",
        description = "Xuất hóa đơn PDF kèm mã xác thực cho đơn hàng đã thanh toán.")
    @ApiResponse(responseCode = "200", description = "Xuất hóa đơn PDF thành công")
    @ApiResponse(responseCode = "400", description = "Đơn chờ thanh toán hoặc đã hủy")
    @ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @GetMapping(value = "/{code}/invoice", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> downloadInvoice(
            @PathVariable String code,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        byte[] pdfBytes = invoicePdfService.generateInvoicePdf(userId, code);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"invoice-" + code + ".pdf\"")
                .body(pdfBytes);
    }
}
