package vn.quatangviet.backend.controller.review;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.quatangviet.backend.model.dto.common.ApiResponse;
import vn.quatangviet.backend.model.dto.common.PaginationMeta;
import vn.quatangviet.backend.model.dto.review.*;
import vn.quatangviet.backend.security.ClientIpResolver;
import vn.quatangviet.backend.service.review.ReviewService;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Đánh giá hộp quà")
public class ReviewController {

    private final ReviewService reviews;
    private final ClientIpResolver ips;

    public ReviewController(ReviewService reviews, ClientIpResolver ips) {
        this.reviews = reviews;
        this.ips = ips;
    }

    @GetMapping("/reviews")
    @Operation(summary = "Xem đánh giá công khai của cửa hàng")
    public ApiResponse<StoreReviews> storefront(
            @RequestParam(required = false) Integer stars,
            @RequestParam(required = false) Boolean hasPhotos,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "6") int limit) {
        var data = reviews.storefront(stars, hasPhotos, page, limit);
        long total = reviews.countStorefront(stars, hasPhotos, data);
        return ApiResponse.ok(data, new PaginationMeta(page, limit, total, (int) Math.ceil((double) total / limit)));
    }

    @GetMapping("/products/{slug}/reviews")
    @Operation(summary = "Xem đánh giá và điểm trung bình")
    public ApiResponse<ProductReviews> product(
            @PathVariable String slug,
            @RequestParam(required = false) Integer stars,
            @RequestParam(required = false) Boolean hasPhotos,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "12") int limit) {
        var result = reviews.product(slug, stars, hasPhotos, page, limit);
        return ApiResponse.ok(result.data(), result.meta());
    }

    @GetMapping("/orders/{code}/reviews")
    @SecurityRequirement(name = "BearerAuth")
    @Operation(summary = "Xem đánh giá của mình theo số đơn hàng")
    public ApiResponse<List<ManagedReview>> mine(Authentication auth, @PathVariable String code) {
        return ApiResponse.ok(reviews.mine((Long) auth.getPrincipal(), code), "Đã tải đánh giá của bạn");
    }

    @PostMapping("/orders/{code}/reviews/{productId}")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "BearerAuth")
    @Operation(summary = "Đánh giá một hộp quà đã nhận")
    public ApiResponse<ManagedReview> create(Authentication auth, @PathVariable String code,
            @PathVariable Long productId, @Valid @RequestBody ReviewRequest request) {
        return ApiResponse.ok(reviews.create((Long) auth.getPrincipal(), code, productId, request),
                "Cảm ơn bạn đã đánh giá");
    }

    @PutMapping("/orders/{code}/reviews/{productId}")
    @SecurityRequirement(name = "BearerAuth")
    @Operation(summary = "Sửa điểm và nhận xét của mình")
    public ApiResponse<ManagedReview> edit(Authentication auth, @PathVariable String code,
            @PathVariable Long productId, @Valid @RequestBody ReviewRequest request) {
        return ApiResponse.ok(reviews.edit((Long) auth.getPrincipal(), code, productId, request),
                "Đã cập nhật đánh giá của bạn");
    }

    @GetMapping("/admin/reviews")
    @SecurityRequirement(name = "BearerAuth")
    @Operation(summary = "Lọc đánh giá theo trạng thái hiển thị")
    public ApiResponse<List<ManagedReview>> listForAdmin(Authentication auth, @RequestParam(required = false) Boolean biAn,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "12") int limit) {
        var result = reviews.listForAdmin((Long) auth.getPrincipal(), biAn, page, limit);
        return ApiResponse.ok(result.getContent(), new PaginationMeta(page, limit, result.getTotalElements(), result.getTotalPages()));
    }

    @PatchMapping("/admin/reviews/{id}/visibility")
    @SecurityRequirement(name = "BearerAuth")
    @Operation(summary = "Ẩn hoặc khôi phục đánh giá")
    public ApiResponse<ManagedReview> moderate(Authentication auth, @PathVariable Long id,
            @Valid @RequestBody ModerationRequest request, HttpServletRequest http) {
        return ApiResponse.ok(reviews.moderate((Long) auth.getPrincipal(), id, request, ips.resolve(http)),
                "Đã cập nhật trạng thái đánh giá");
    }
}
