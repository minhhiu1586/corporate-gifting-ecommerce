package vn.quatangviet.backend.controller.catalog;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.catalog.ProductDetailResponse;
import vn.quatangviet.backend.model.dto.catalog.ProductFilterCriteria;
import vn.quatangviet.backend.model.dto.catalog.ProductListResponse;
import vn.quatangviet.backend.model.dto.catalog.ProductSearchResult;
import vn.quatangviet.backend.service.catalog.ProductService;

import java.math.BigDecimal;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/products", produces = MediaType.APPLICATION_JSON_VALUE)
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @Operation(tags = "Danh mục và Sản phẩm", summary = "Tìm kiếm và lọc hộp quà",
        description = "Hỗ trợ lọc theo từ khóa, danh mục, dịp lễ, khoảng giá, cá nhân hóa, đang giảm giá, sắp xếp và phân trang.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách hộp quà thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Kiểm tra lại bộ lọc sản phẩm")
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<ProductListResponse> listProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String dipLe,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean customizable,
            @RequestParam(required = false) Boolean onSale,
            @RequestParam(required = false, defaultValue = "newest") String sort,
            @RequestParam(required = false, defaultValue = "1") Integer page,
            @RequestParam(required = false, defaultValue = "12") Integer limit) {
        ProductFilterCriteria criteria = new ProductFilterCriteria(
                q, category, dipLe, minPrice, maxPrice, customizable, sort, page, limit, onSale);
        ProductSearchResult result = productService.searchProducts(criteria);
        return ok(result.data(), result.meta());
    }

    @Operation(tags = "Danh mục và Sản phẩm", summary = "Xem chi tiết hộp quà theo slug",
        description = "Trả về thông tin hộp quà, thành phần combo và các bậc chiết khấu theo số lượng.")
    @ApiResponse(responseCode = "200", description = "Tải chi tiết hộp quà thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @GetMapping("/{slug}")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<ProductDetailResponse> getProductDetail(
            @PathVariable String slug) {
        return ok(productService.getProductBySlug(slug), "Đã tải chi tiết hộp quà");
    }
}
