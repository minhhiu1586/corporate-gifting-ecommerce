package vn.quatangviet.backend.controller.design;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import vn.quatangviet.backend.model.dto.design.MediaUploadResponse;
import vn.quatangviet.backend.service.design.MediaUploadService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping("/api/v1/uploads")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class MediaUploadController {

    private final MediaUploadService mediaUploadService;

    public MediaUploadController(MediaUploadService mediaUploadService) {
        this.mediaUploadService = mediaUploadService;
    }

    @Operation(tags = "Canvas Studio và Mã QR", summary = "Tải ảnh logo, chữ ký hoặc ảnh thiệp",
        description = "Chấp nhận ảnh PNG/JPG tối đa 5MB vào thư mục logo, signature hoặc preview.")
    @SecurityRequirement(name = "BearerAuth")
    @ApiResponse(responseCode = "201", description = "Tải ảnh thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
    @ApiResponse(responseCode = "503", description = "Tạm thời chưa thể tải ảnh lên")
    @PostMapping(
            value = "/media",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<MediaUploadResponse> uploadMedia(
            @RequestPart("file") MultipartFile file,
            @RequestParam(defaultValue = "preview") String folder) {
        return ok(mediaUploadService.uploadImage(file, folder), "Đã tải ảnh lên thành công");
    }

    @Operation(tags = "Canvas Studio và Mã QR", summary = "Xem ảnh lưu cục bộ khi chạy dev",
        description = "Chỉ đọc ảnh cũ đã lưu trên máy phát triển.")
    @GetMapping("/files/{folder}/{filename}")
    public ResponseEntity<byte[]> getLocalFile(
            @PathVariable String folder,
            @PathVariable String filename) {
        byte[] content = mediaUploadService.loadLocalFile(folder, filename);
        return ResponseEntity.ok()
                .contentType(mediaUploadService.resolveMediaType(filename))
                .body(content);
    }
}
