package vn.quatangviet.backend.controller.catalog;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.catalog.ProductListResponse;
import vn.quatangviet.backend.model.dto.common.ApiResponse;
import vn.quatangviet.backend.service.catalog.ProductDiscoveryService;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Danh mục và Sản phẩm")
public class ProductDiscoveryController {
    private final ProductDiscoveryService discovery;

    public ProductDiscoveryController(ProductDiscoveryService discovery) {
        this.discovery = discovery;
    }

    @Operation(summary = "Xem quà tương tự theo danh mục và giá")
    @GetMapping("/products/{slug}/similar")
    public ApiResponse<ProductListResponse> similar(@PathVariable String slug) {
        return ApiResponse.ok(discovery.similar(slug), "Đã tải hộp quà tương tự");
    }

    @Operation(summary = "Xem quà bán chạy theo số hộp đã giao")
    @GetMapping("/products/recommendations/best-sellers")
    public ApiResponse<ProductListResponse> bestSellers() {
        return ApiResponse.ok(discovery.bestSellers(), "Đã tải hộp quà bán chạy");
    }

    @Operation(summary = "Xem gợi ý theo lịch sử mua và xem")
    @SecurityRequirement(name = "BearerAuth")
    @GetMapping("/me/recommendations")
    public ResponseEntity<ApiResponse<ProductListResponse>> personal(@AuthenticationPrincipal Long userId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.ok(discovery.personal(userId), "Đã tải gợi ý dành cho bạn"));
    }

    @Operation(summary = "Xem lại các hộp quà trong 30 ngày")
    @SecurityRequirement(name = "BearerAuth")
    @GetMapping("/me/recently-viewed")
    public ResponseEntity<ApiResponse<ProductListResponse>> recent(@AuthenticationPrincipal Long userId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.ok(discovery.recent(userId), "Đã tải hộp quà vừa xem"));
    }
}
