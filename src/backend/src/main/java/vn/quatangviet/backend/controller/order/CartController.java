package vn.quatangviet.backend.controller.order;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.order.CartItemAddRequest;
import vn.quatangviet.backend.model.dto.order.CartItemMutationResponse;
import vn.quatangviet.backend.model.dto.order.CartItemUpdateRequest;
import vn.quatangviet.backend.model.dto.order.CartItemUpdateResponse;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.model.dto.order.DeleteResponse;
import vn.quatangviet.backend.service.order.CartService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/cart", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @Operation(tags = "Giỏ hàng", summary = "Xem giỏ hàng và chiết khấu theo số lượng",
        description = "Trả danh sách hộp quà trong giỏ, mức chiết khấu từng mã và trạng thái miễn phí Premium.")
    @ApiResponse(responseCode = "200", description = "Tải giỏ hàng thành công", useReturnTypeSchema = true)
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<CartResponse> getCart(
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(cartService.getCart(userId), "Đã tải giỏ hàng");
    }

    @Operation(tags = "Giỏ hàng", summary = "Thêm hộp quà vào giỏ hàng",
        description = "Cộng số hộp cùng mã trong giỏ, kể cả khi chọn thiệp khác. Thêm vào giỏ chưa giữ hàng.")
    @ApiResponse(responseCode = "201", description = "Thêm vào giỏ hàng thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Thiết kế sai hộp quà hoặc hộp quà không hỗ trợ cá nhân hóa")
    @ApiResponse(responseCode = "404", description = "Không tìm thấy hộp quà hoặc thiết kế của bạn")
    @ApiResponse(responseCode = "409", description = "Không đủ hàng hoặc hộp quà đã ngừng bán")
    @PostMapping("/items")
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<CartItemMutationResponse> addItem(
            @Valid @RequestBody CartItemAddRequest request,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(cartService.addItem(userId, request), "Đã thêm vào giỏ hàng");
    }

    @Operation(tags = "Giỏ hàng", summary = "Cập nhật số lượng mục trong giỏ",
        description = "Thay số lượng của dòng đã chọn và tính cả các dòng khác cùng mã hộp quà khi kiểm tra tồn kho.")
    @ApiResponse(responseCode = "200", description = "Cập nhật giỏ hàng thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "409", description = "Không đủ hàng hoặc hộp quà đã ngừng bán")
    @PatchMapping("/items/{id}")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<CartItemUpdateResponse> updateItem(
            @PathVariable Long id,
            @Valid @RequestBody CartItemUpdateRequest request,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(cartService.updateItem(userId, id, request), "Đã cập nhật số lượng");
    }

    @Operation(tags = "Giỏ hàng", summary = "Xóa mục khỏi giỏ hàng",
        description = "Xóa một dòng hộp quà khỏi giỏ hàng của người dùng hiện tại.")
    @ApiResponse(responseCode = "200", description = "Xóa khỏi giỏ hàng thành công", useReturnTypeSchema = true)
    @DeleteMapping("/items/{id}")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<DeleteResponse> deleteItem(
            @PathVariable Long id,
            Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ok(cartService.deleteItem(userId, id), "Đã xóa khỏi giỏ hàng");
    }
}
