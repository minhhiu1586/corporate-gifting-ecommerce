package vn.quatangviet.backend.controller.review;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import vn.quatangviet.backend.model.dto.common.ApiResponse;
import vn.quatangviet.backend.model.dto.review.ReviewPhoto;
import vn.quatangviet.backend.service.review.ReviewPhotoService;
import vn.quatangviet.backend.service.review.ReviewPhotoStorage;

@RestController
@RequestMapping("/api/v1/orders/{code}/reviews/{productId}/photos")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Ảnh đánh giá hộp quà")
public class ReviewPhotoController {
    private final ReviewPhotoStorage storage;
    private final ReviewPhotoService service;

    public ReviewPhotoController(ReviewPhotoStorage storage, ReviewPhotoService service) {
        this.storage = storage;
        this.service = service;
    }

    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ReviewPhoto> add(Authentication auth, @PathVariable String code, @PathVariable Long productId,
                                        @RequestPart("file") MultipartFile file) {
        return ApiResponse.ok(storage.upload((Long) auth.getPrincipal(), code, productId, null, file),
                "Đã thêm ảnh vào đánh giá");
    }

    @PutMapping(value = "/{photoId}", consumes = "multipart/form-data")
    public ApiResponse<ReviewPhoto> replace(Authentication auth, @PathVariable String code, @PathVariable Long productId,
                                            @PathVariable Long photoId, @RequestPart("file") MultipartFile file) {
        return ApiResponse.ok(storage.upload((Long) auth.getPrincipal(), code, productId, photoId, file),
                "Đã thay ảnh đánh giá");
    }

    @DeleteMapping("/{photoId}")
    public ApiResponse<Boolean> remove(Authentication auth, @PathVariable String code, @PathVariable Long productId,
                                       @PathVariable Long photoId) {
        service.remove((Long) auth.getPrincipal(), code, productId, photoId);
        return ApiResponse.ok(true, "Đã gỡ ảnh khỏi đánh giá");
    }
}
