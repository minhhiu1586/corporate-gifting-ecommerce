package vn.quatangviet.backend.service.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.CatalogMapper;
import vn.quatangviet.backend.model.dto.common.PaginationMeta;
import vn.quatangviet.backend.model.dto.catalog.ProductDetailResponse;
import vn.quatangviet.backend.model.dto.catalog.ProductFilterCriteria;
import vn.quatangviet.backend.model.dto.catalog.ProductListResponse;
import vn.quatangviet.backend.model.dto.catalog.ProductSearchResult;
import vn.quatangviet.backend.model.dto.catalog.ProductSummaryResponse;
import vn.quatangviet.backend.model.entity.ChietKhauSoLuong;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaSpecification;

import java.util.List;

@Service
public class ProductService {

    private static final int DEFAULT_PAGE = 1;
    private static final int DEFAULT_LIMIT = 12;
    private static final int MAX_LIMIT = 50;

    private final HopQuaRepository products;
    private final ChietKhauSoLuongRepository discounts;
    private final CatalogMapper mapper;

    public ProductService(
            HopQuaRepository products,
            ChietKhauSoLuongRepository discounts,
            CatalogMapper mapper) {
        this.products = products;
        this.discounts = discounts;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public ProductSearchResult searchProducts(ProductFilterCriteria criteria) {
        if (criteria.minPrice() != null && criteria.maxPrice() != null
                && criteria.minPrice().compareTo(criteria.maxPrice()) > 0) {
            throw AppException.forField(ErrorCode.INVALID_PRICE_RANGE, "maxPrice",
                    "Giá tối đa không được thấp hơn giá tối thiểu");
        }

        int page = criteria.page() == null || criteria.page() < 1 ? DEFAULT_PAGE : criteria.page();
        int limit = criteria.limit() == null || criteria.limit() < 1
                ? DEFAULT_LIMIT
                : Math.min(criteria.limit(), MAX_LIMIT);

        PageRequest pageable = PageRequest.of(page - 1, limit, resolveSort(criteria.sort()));
        Page<HopQua> result = products.findAll(HopQuaSpecification.fromFilter(criteria), pageable);

        List<ProductSummaryResponse> items = result.getContent().stream()
                .map(mapper::toProductSummary)
                .toList();
        PaginationMeta meta = new PaginationMeta(
                page,
                limit,
                result.getTotalElements(),
                result.getTotalPages()
        );
        return new ProductSearchResult(new ProductListResponse(items), meta);
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse getProductBySlug(String slug) {
        HopQua product = products.findByDuongDanSlugAndTrangThai(slug, "ACTIVE")
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
        List<ChietKhauSoLuong> tiers = discounts
                .findByHopQua_MaHopQuaAndTrangThaiTrueOrderBySoLuongToiThieuAsc(product.getMaHopQua());
        return mapper.toProductDetail(product, tiers);
    }

    private Sort resolveSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Order.desc("ngayTao"), Sort.Order.desc("maHopQua"));
        }
        return switch (sort.trim().toLowerCase()) {
            case "price_asc" -> Sort.by(Sort.Order.asc("giaCoBan"), Sort.Order.desc("maHopQua"));
            case "price_desc" -> Sort.by(Sort.Order.desc("giaCoBan"), Sort.Order.desc("maHopQua"));
            case "name_asc" -> Sort.by(Sort.Order.asc("tenHopQua"));
            default -> Sort.by(Sort.Order.desc("ngayTao"), Sort.Order.desc("maHopQua"));
        };
    }
}
