package vn.quatangviet.backend.controller.catalog;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Schema;
import vn.quatangviet.backend.model.entity.DoiTuongNhan;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.catalog.GiftRecommendation;
import vn.quatangviet.backend.model.dto.common.ApiResponse;
import vn.quatangviet.backend.service.catalog.RecommendationService;

import java.util.List;

@RestController
public class RecommendationController {
    private final RecommendationService recommendations;

    public RecommendationController(RecommendationService recommendations) {
        this.recommendations = recommendations;
    }

    @Operation(tags = "Danh mục và Sản phẩm", summary = "Gợi ý tối đa ba hộp quà",
            description = "Ngân sách tính bằng đồng cho toàn bộ số hộp. Mỗi lựa chọn được tính riêng, chưa áp dụng voucher, phí giao và in đặc biệt.")
    @GetMapping("/api/v1/products/recommendations")
    public ResponseEntity<ApiResponse<List<GiftRecommendation>>> recommend(Authentication auth,
            @RequestParam int soLuong, @RequestParam long nganSach,
            @RequestParam(required = false) String dipLe, @RequestParam(defaultValue = "false") boolean canLogo,
            @Parameter(description = "Chỉ lấy quà đúng nhóm người nhận", schema = @Schema(implementation = DoiTuongNhan.class))
            @RequestParam(required = false) String doiTuongNhan) {
        Long user = auth != null && auth.getPrincipal() instanceof Long id ? id : null;
        var items = recommendations.recommend(user, soLuong, nganSach, dipLe, canLogo, doiTuongNhan);
        String message = items.isEmpty() ? "Chưa có hộp quà phù hợp" : "Chưa gồm phí giao, in đặc biệt và voucher";
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.ok(items, message));
    }
}
