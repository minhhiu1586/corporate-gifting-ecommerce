package vn.quatangviet.backend.controller.address;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.quatangviet.backend.model.dto.address.AddressRequest;
import vn.quatangviet.backend.model.dto.address.AddressResponse;
import vn.quatangviet.backend.service.address.AddressService;

import java.util.List;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping("/api/v1/addresses")
@Tag(name = "Sổ địa chỉ")
@SecurityRequirement(name = "BearerAuth")
@PreAuthorize("hasAnyRole('KHACH_HANG', 'DOANH_NGHIEP')")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "403", description = "Chỉ dành cho khách hàng cá nhân và doanh nghiệp")
public class AddressController {

    private final AddressService addresses;

    public AddressController(AddressService addresses) {
        this.addresses = addresses;
    }

    @GetMapping
    @Operation(summary = "Xem sổ địa chỉ", description = "Địa chỉ mặc định đứng đầu, sau đó là các địa chỉ mới nhất.")
    @ApiResponse(responseCode = "200", description = "Danh sách địa chỉ", useReturnTypeSchema = true)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<AddressResponse>> list(
            @AuthenticationPrincipal Long userId) {
        return ok(addresses.list(userId), "Đã tải sổ địa chỉ");
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Lưu địa chỉ giao hàng", description = "Địa chỉ đầu tiên được chọn làm mặc định.")
    @ApiResponse(responseCode = "201", description = "Đã lưu địa chỉ", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Kiểm tra lại thông tin người nhận và địa chỉ")
    @ApiResponse(responseCode = "409", description = "Đã đạt giới hạn địa chỉ")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<AddressResponse> create(
            @AuthenticationPrincipal Long userId, @Valid @RequestBody AddressRequest request) {
        return ok(addresses.create(userId, request), "Đã lưu địa chỉ giao hàng");
    }

    @PutMapping("/{id}")
    @Operation(summary = "Sửa địa chỉ đã lưu")
    @ApiResponse(responseCode = "200", description = "Đã sửa địa chỉ", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Kiểm tra lại thông tin người nhận và địa chỉ")
    @ApiResponse(responseCode = "404", description = "Không tìm thấy địa chỉ này")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<AddressResponse> update(
            @AuthenticationPrincipal Long userId, @PathVariable Long id, @Valid @RequestBody AddressRequest request) {
        return ok(addresses.update(userId, id, request), "Đã cập nhật địa chỉ giao hàng");
    }

    @PatchMapping("/{id}/default")
    @Operation(summary = "Chọn địa chỉ mặc định")
    @ApiResponse(responseCode = "200", description = "Địa chỉ mặc định", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Mã địa chỉ không hợp lệ")
    @ApiResponse(responseCode = "404", description = "Không tìm thấy địa chỉ này")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<AddressResponse> setDefault(
            @AuthenticationPrincipal Long userId, @PathVariable Long id) {
        return ok(addresses.setDefault(userId, id), "Đã chọn địa chỉ mặc định");
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa địa chỉ khỏi sổ", description = "Nếu xóa địa chỉ mặc định, chọn địa chỉ mới nhất còn lại.")
    @ApiResponse(responseCode = "200", description = "Đã xóa địa chỉ", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Mã địa chỉ không hợp lệ")
    @ApiResponse(responseCode = "404", description = "Không tìm thấy địa chỉ này")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<Void> delete(
            @AuthenticationPrincipal Long userId, @PathVariable Long id) {
        addresses.delete(userId, id);
        return ok(null, "Đã xóa địa chỉ giao hàng");
    }
}
