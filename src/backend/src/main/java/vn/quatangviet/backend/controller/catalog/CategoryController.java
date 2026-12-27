package vn.quatangviet.backend.controller.catalog;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.catalog.CategoryResponse;
import vn.quatangviet.backend.service.catalog.CategoryService;

import java.util.List;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/categories", produces = MediaType.APPLICATION_JSON_VALUE)
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @Operation(tags = "Danh mục và Sản phẩm", summary = "Lấy danh sách danh mục",
        description = "Trả về các danh mục đang hiển thị, hỗ trợ lọc theo dịp lễ.")
    @ApiResponse(responseCode = "200", description = "Tải danh sách danh mục thành công", useReturnTypeSchema = true)
    @GetMapping
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<CategoryResponse>> listCategories(
            @RequestParam(required = false) String dipLe) {
        return ok(categoryService.getActiveCategories(dipLe), "Đã tải danh sách danh mục");
    }
}
