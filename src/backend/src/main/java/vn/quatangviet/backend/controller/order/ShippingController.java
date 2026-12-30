package vn.quatangviet.backend.controller.order;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.order.ShippingQuoteRequest;
import vn.quatangviet.backend.model.dto.order.ShippingQuoteResponse;
import vn.quatangviet.backend.service.order.ShippingCalculator;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/shipping", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
@ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class ShippingController {

    private final ShippingCalculator shippingCalculator;

    public ShippingController(ShippingCalculator shippingCalculator) {
        this.shippingCalculator = shippingCalculator;
    }

    @Operation(tags = "Đơn hàng và Thanh toán", summary = "Tính phí vận chuyển nhiều địa chỉ",
        description = "Tính khoảng cách Haversine từ kho tới từng điểm giao và tổng phí vận chuyển.")
    @ApiResponse(responseCode = "200", description = "Tính phí vận chuyển thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Kiểm tra điểm giao, vị trí và số hộp")
    @PostMapping("/quote")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<ShippingQuoteResponse> quoteShipping(
            @Valid @RequestBody ShippingQuoteRequest request) {
        return ok(shippingCalculator.quoteShipments(request.shipments()), "Đã tính phí vận chuyển");
    }
}
