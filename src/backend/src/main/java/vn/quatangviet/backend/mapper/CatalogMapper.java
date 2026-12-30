package vn.quatangviet.backend.mapper;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.catalog.AdminProductResponse;
import vn.quatangviet.backend.model.dto.catalog.CategoryResponse;
import vn.quatangviet.backend.model.dto.catalog.ProductDetailResponse;
import vn.quatangviet.backend.model.dto.catalog.ProductSummaryResponse;
import vn.quatangviet.backend.model.dto.catalog.QuantityDiscountDto;
import vn.quatangviet.backend.model.entity.ChietKhauSoLuong;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;

import java.util.List;

@Component
public class CatalogMapper {

    private final ObjectMapper objectMapper;

    public CatalogMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public CategoryResponse toCategoryResponse(DanhMuc category) {
        return new CategoryResponse(
                category.getMaDanhMuc(),
                category.getTenDanhMuc(),
                category.getDuongDanSlug(),
                category.getDipLe(),
                category.getMoTa(),
                category.getAnhBiaUrl(),
                category.getThuTuHienThi()
        );
    }

    public ProductSummaryResponse toProductSummary(HopQua product) {
        DanhMuc category = product.getDanhMuc();
        return new ProductSummaryResponse(
                product.getMaHopQua(),
                product.getMaSku(),
                product.getTenHopQua(),
                product.getDuongDanSlug(),
                product.getMoTaNgan(),
                product.getGiaCoBan(),
                product.getGiaNiemYet(),
                product.getTonKho(),
                product.getTrongLuongGram(),
                product.getChoPhepCaNhanHoa(),
                product.getAnhDaiDienUrl(),
                product.getTrangThai(),
                category != null ? category.getMaDanhMuc() : null,
                category != null ? category.getTenDanhMuc() : null,
                category != null ? category.getDuongDanSlug() : null,
                category != null ? category.getDipLe() : null
        );
    }

    public ProductDetailResponse toProductDetail(HopQua product, List<ChietKhauSoLuong> tiers) {
        List<QuantityDiscountDto> discountDtos = tiers.stream()
                .map(t -> new QuantityDiscountDto(t.getSoLuongToiThieu(), t.getPhanTramGiam()))
                .toList();
        return new ProductDetailResponse(
                toProductSummary(product),
                product.getMoTaChiTiet(),
                parseComboJson(product.getThanhPhanCombo()),
                discountDtos,
                product.getDoiTuongNhan()
        );
    }

    public AdminProductResponse toAdminProductResponse(HopQua product) {
        return new AdminProductResponse(
                product.getMaHopQua(),
                product.getMaSku(),
                product.getTenHopQua(),
                product.getDuongDanSlug(),
                product.getTrangThai(),
                product.getDoiTuongNhan()
        );
    }

    private JsonNode parseComboJson(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readTree(rawJson);
        } catch (JsonProcessingException ex) {
            return objectMapper.getNodeFactory().textNode(rawJson);
        }
    }
}
