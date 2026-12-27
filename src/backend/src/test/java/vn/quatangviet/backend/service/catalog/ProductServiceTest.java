package vn.quatangviet.backend.service.catalog;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.CatalogMapper;
import vn.quatangviet.backend.model.dto.catalog.ProductDetailResponse;
import vn.quatangviet.backend.model.dto.catalog.ProductFilterCriteria;
import vn.quatangviet.backend.model.dto.catalog.ProductSearchResult;
import vn.quatangviet.backend.model.entity.ChietKhauSoLuong;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private HopQuaRepository products;

    @Mock
    private ChietKhauSoLuongRepository discounts;

    private ProductService productService;

    @BeforeEach
    void setUp() {
        productService = new ProductService(products, discounts, new CatalogMapper(new ObjectMapper()));
    }

    @Test
    void searchProducts_invalidPriceRange_throwsBadRequest() {
        ProductFilterCriteria criteria = new ProductFilterCriteria(
                null, null, null,
                new BigDecimal("2000000"), new BigDecimal("500000"),
                null, "newest", 1, 12);

        AppException ex = assertThrows(AppException.class, () -> productService.searchProducts(criteria));
        assertEquals(ErrorCode.INVALID_PRICE_RANGE, ex.getErrorCode());
    }

    @Test
    @SuppressWarnings("unchecked")
    void searchProducts_capsLimitAndReturnsPaginationMeta() {
        HopQua gift = createProduct(10L, "HQ-TET-01", "Hộp Quà Tết An Khang", "hop-qua-tet-an-khang");
        when(products.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(gift)));

        ProductFilterCriteria criteria = new ProductFilterCriteria(
                "Tết", "qua-tet", "TET",
                new BigDecimal("300000"), new BigDecimal("1500000"),
                true, "price_asc", 0, 200);

        ProductSearchResult result = productService.searchProducts(criteria);

        assertEquals(1, result.data().items().size());
        assertEquals(1, result.meta().page());
        assertEquals(50, result.meta().limit());
        assertEquals(1L, result.meta().total());

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(products).findAll(any(Specification.class), captor.capture());
        assertEquals(0, captor.getValue().getPageNumber());
        assertEquals(50, captor.getValue().getPageSize());
    }

    @Test
    void getProductBySlug_found_returnsComboJsonAndQuantityTiers() {
        HopQua gift = createProduct(10L, "HQ-TET-01", "Hộp Quà Tết An Khang", "hop-qua-tet-an-khang");
        gift.setThanhPhanCombo("[{\"ten\":\"Trà Ô Long\",\"soLuong\":1}]");

        ChietKhauSoLuong tier1 = createTier(gift, 10, new BigDecimal("5.00"));
        ChietKhauSoLuong tier2 = createTier(gift, 30, new BigDecimal("10.00"));

        when(products.findByDuongDanSlugAndTrangThai("hop-qua-tet-an-khang", "ACTIVE"))
                .thenReturn(Optional.of(gift));
        when(discounts.findByHopQua_MaHopQuaAndTrangThaiTrueOrderBySoLuongToiThieuAsc(10L))
                .thenReturn(List.of(tier1, tier2));

        ProductDetailResponse detail = productService.getProductBySlug("hop-qua-tet-an-khang");

        assertEquals("HQ-TET-01", detail.hopQua().maSku());
        assertNotNull(detail.thanhPhanCombo());
        assertEquals(1, detail.thanhPhanCombo().size());
        assertEquals(2, detail.chietKhauSoLuong().size());
        assertEquals(10, detail.chietKhauSoLuong().get(0).minQty());
        assertEquals(new BigDecimal("10.00"), detail.chietKhauSoLuong().get(1).percent());
    }

    @Test
    void getProductBySlug_missing_throwsNotFound() {
        when(products.findByDuongDanSlugAndTrangThai("khong-ton-tai", "ACTIVE"))
                .thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class,
                () -> productService.getProductBySlug("khong-ton-tai"));
        assertEquals(ErrorCode.PRODUCT_NOT_FOUND, ex.getErrorCode());
    }

    private HopQua createProduct(Long id, String sku, String name, String slug) {
        DanhMuc category = new DanhMuc();
        category.setMaDanhMuc(1L);
        category.setTenDanhMuc("Quà Tết");
        category.setDuongDanSlug("qua-tet");
        category.setDipLe("TET");

        HopQua gift = new HopQua();
        gift.setMaHopQua(id);
        gift.setDanhMuc(category);
        gift.setMaSku(sku);
        gift.setTenHopQua(name);
        gift.setDuongDanSlug(slug);
        gift.setGiaCoBan(new BigDecimal("650000"));
        gift.setTonKho(120);
        gift.setChoPhepCaNhanHoa(true);
        gift.setTrangThai("ACTIVE");
        return gift;
    }

    private ChietKhauSoLuong createTier(HopQua product, int minQty, BigDecimal percent) {
        ChietKhauSoLuong tier = new ChietKhauSoLuong();
        tier.setHopQua(product);
        tier.setSoLuongToiThieu(minQty);
        tier.setPhanTramGiam(percent);
        tier.setTrangThai(true);
        return tier;
    }
}
