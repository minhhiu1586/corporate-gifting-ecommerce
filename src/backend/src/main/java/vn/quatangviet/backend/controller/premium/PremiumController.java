package vn.quatangviet.backend.controller.premium;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;
import vn.quatangviet.backend.model.dto.premium.PremiumCheckout;
import vn.quatangviet.backend.model.dto.premium.PremiumStatus;
import vn.quatangviet.backend.service.premium.PremiumPaymentService;
import vn.quatangviet.backend.service.premium.PremiumService;

@RestController
@RequestMapping("/api/v1/premium")
@Tag(name = "Thành viên Premium")
@SecurityRequirement(name = "BearerAuth")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
public class PremiumController {

    private final PremiumService premium;
    private final PremiumPaymentService payments;

    public PremiumController(PremiumService premium, PremiumPaymentService payments) {
        this.premium = premium;
        this.payments = payments;
    }

    @GetMapping
    @ApiResponse(responseCode = "200", description = "Thông tin gói", useReturnTypeSchema = true)
    @Operation(summary = "Xem thời hạn Premium và thiết kế yêu thích")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<PremiumStatus> status(@AuthenticationPrincipal Long userId) {
        return ok(premium.status(userId), "Đã tải thông tin gói Premium");
    }

    @PostMapping("/checkout")
    @ApiResponse(responseCode = "200", description = "Liên kết và mã VietQR", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Mã đã thanh toán hoặc hết hạn")
    @ApiResponse(responseCode = "503", description = "Chưa thể thanh toán qua PayOS")
    @Operation(summary = "Đăng ký hoặc gia hạn Premium 30 ngày",
            description = "Dùng lại mã đang chờ trong 15 phút. Chỉ kích hoạt sau khi PayOS xác nhận.")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<PremiumCheckout> checkout(@AuthenticationPrincipal Long userId) {
        Long id = payments.reserve(userId);
        return ok(payments.checkout(userId, id), "Đã tạo mã thanh toán Premium");
    }

    @PutMapping("/favorites/{id}")
    @ApiResponse(responseCode = "200", description = "Đã yêu thích", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @ApiResponse(responseCode = "409", description = "Danh sách yêu thích đã đầy")
    @Operation(summary = "Thêm thiết kế của bạn vào yêu thích")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<PremiumStatus> add(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        return ok(premium.favorite(userId, id, true), "Đã thêm vào danh sách yêu thích");
    }

    @DeleteMapping("/favorites/{id}")
    @ApiResponse(responseCode = "200", description = "Đã bỏ yêu thích", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @Operation(summary = "Bỏ yêu thích và giữ nguyên thiết kế")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<PremiumStatus> remove(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        return ok(premium.favorite(userId, id, false), "Đã bỏ khỏi danh sách yêu thích");
    }
}
