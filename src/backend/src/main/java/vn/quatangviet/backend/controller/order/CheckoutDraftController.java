package vn.quatangviet.backend.controller.order;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.quatangviet.backend.model.dto.checkout.DraftResponse;
import vn.quatangviet.backend.model.dto.checkout.SaveDraftRequest;
import vn.quatangviet.backend.service.order.CheckoutDraftService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping("/api/v1/checkout/draft")
@Tag(name = "Bản nháp đặt hàng")
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasAnyRole('KHACH_HANG', 'DOANH_NGHIEP')")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
public class CheckoutDraftController {

    private final CheckoutDraftService drafts;

    public CheckoutDraftController(CheckoutDraftService drafts) {
        this.drafts = drafts;
    }

    @GetMapping
    @Operation(summary = "Xem lại bản nháp và kiểm tra giỏ hàng",
            description = "Nếu canPhanBoLai là true, hãy kiểm tra số hộp từng dòng và từng điểm. Xem lại không gia hạn bản nháp.")
    @ApiResponse(responseCode = "200", description = "Kiểm tra coBanNhap trước khi điền biểu mẫu", useReturnTypeSchema = true)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<DraftResponse> get(
            @AuthenticationPrincipal Long userId) {
        var response = drafts.get(userId);
        return ok(response, response.coBanNhap() ? "Đã tải bản nháp đặt hàng" : "Bạn chưa có bản nháp nào");
    }

    @PutMapping
    @Operation(summary = "Lưu thông tin đặt hàng trong 12 giờ",
            description = "Gửi toàn bộ biểu mẫu, gồm phanBo đã chọn ở từng điểm dù chưa chia đủ. "
                    + "Khi sửa, gửi kèm phienBan mới nhất. Không giữ hàng hay lượt giảm giá.")
    @ApiResponse(responseCode = "200", description = "Đã lưu, trả phiên bản để sửa tiếp", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Giỏ trống hoặc thông tin chưa hợp lệ")
    @ApiResponse(responseCode = "409", description = "Bản nháp đã thay đổi hoặc hết hạn")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<DraftResponse> save(
            @AuthenticationPrincipal Long userId, @Valid @RequestBody SaveDraftRequest request) {
        return ok(drafts.save(userId, request), "Đã lưu bản nháp đặt hàng");
    }

    @DeleteMapping
    @Operation(summary = "Bỏ bản nháp và giữ nguyên giỏ hàng")
    @ApiResponse(responseCode = "200", description = "Đã bỏ bản nháp", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Cần gửi phiên bản của bản nháp")
    @ApiResponse(responseCode = "409", description = "Bản nháp đã thay đổi")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<Void> discard(
            @AuthenticationPrincipal Long userId,
            @Parameter(description = "Phiên bản nhận từ lần lưu hoặc xem gần nhất") @RequestParam String phienBan) {
        drafts.discard(userId, phienBan);
        return ok(null, "Đã xóa bản nháp đặt hàng");
    }
}
