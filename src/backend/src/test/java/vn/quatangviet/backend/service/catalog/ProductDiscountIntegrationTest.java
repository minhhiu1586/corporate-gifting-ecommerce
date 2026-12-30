package vn.quatangviet.backend.service.catalog;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.model.dto.catalog.AdminProductCreateRequest;
import vn.quatangviet.backend.model.dto.catalog.AdminProductResponse;
import vn.quatangviet.backend.model.dto.catalog.AdminProductUpdateRequest;
import vn.quatangviet.backend.model.dto.catalog.QuantityDiscountDto;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.order.PricingCalculator;
import vn.quatangviet.backend.service.payment.PaymentGateway;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@MockitoBean(types = {MediaUploadService.class, PaymentGateway.class, BrevoEmailService.class})
@Transactional
class ProductDiscountIntegrationTest {

    @Autowired private AdminProductService admin;
    @Autowired private ProductService catalog;
    @Autowired private PricingCalculator pricing;
    @Autowired private DanhMucRepository categories;
    @Autowired private HopQuaRepository products;

    private Long categoryId;

    @BeforeEach
    void createCategory() {
        DanhMuc category = new DanhMuc();
        category.setTenDanhMuc("Quà theo số lượng");
        category.setDuongDanSlug("qua-theo-so-luong");
        categoryId = categories.save(category).getMaDanhMuc();
    }

    @ParameterizedTest
    @CsvSource({"9,0", "10,5", "29,5", "30,10", "99,10", "100,15", "101,15"})
    void defaultTiersApplyToAllBoxesAtEachThreshold(int quantity, int percent) {
        var product = create("DEFAULT", null);
        MucGioHang item = new MucGioHang();
        item.setHopQua(products.findById(product.maHopQua()).orElseThrow());
        item.setSoLuong(quantity);

        var cart = pricing.calculateCart(1L, List.of(item));

        assertThat(cart.items().get(0).phanTramGiam()).isEqualByComparingTo(BigDecimal.valueOf(percent));
        assertThat(cart.giamTheoSoLuong()).isEqualByComparingTo(BigDecimal.valueOf(2000L * quantity * percent));
    }

    @Test
    void explicitEmptyAndCustomTiersOverrideDefaultsOnlyForThatProduct() {
        var disabled = create("OFF", List.of());
        var custom = create("CUSTOM", List.of(new QuantityDiscountDto(12, new BigDecimal("7.50"))));
        var standard = create("STANDARD", null);

        assertThat(tiers(disabled)).isEmpty();
        assertThat(tiers(custom)).containsExactly(new QuantityDiscountDto(12, new BigDecimal("7.50")));
        assertThat(tiers(standard)).extracting(QuantityDiscountDto::minQty).containsExactly(10, 30, 100);
    }

    @Test
    void updateCanReuseThresholdsAndKeepDiscountsDisabled() {
        var product = create("EDIT", null);
        var replacement = List.of(new QuantityDiscountDto(10, new BigDecimal("7.00")));

        update(product, replacement);
        update(product, null);
        assertThat(tiers(product)).isEqualTo(replacement);

        update(product, List.of());
        update(product, null);
        assertThat(tiers(product)).isEmpty();
    }

    @Test
    void recommendationRouteCannotBeUsedAsProductSlug() {
        var request = new AdminProductCreateRequest(categoryId, "BLOCKED", "Recommendations", null,
                null, null, null, BigDecimal.valueOf(200000), null, 200, null, true, null, null, List.of(), null);
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> admin.createProduct(request, null, "127.0.0.1"))
                .isInstanceOf(vn.quatangviet.backend.exception.AppException.class)
                .hasMessage("Vui lòng chọn đường dẫn sản phẩm khác");
    }

    private AdminProductResponse create(String sku, List<QuantityDiscountDto> tiers) {
        var request = new AdminProductCreateRequest(categoryId, sku, "Hộp quà " + sku, null,
                null, null, null, BigDecimal.valueOf(200000), null, 200, null, true, null, null, tiers, null);
        return admin.createProduct(request, null, "127.0.0.1");
    }

    private void update(AdminProductResponse product, List<QuantityDiscountDto> tiers) {
        var request = new AdminProductUpdateRequest(null, null, null, null, null, null, null,
                null, null, 180, null, null, null, null, tiers, null);
        admin.updateProduct(product.maHopQua(), request, null, "127.0.0.1");
    }

    private List<QuantityDiscountDto> tiers(AdminProductResponse product) {
        return catalog.getProductBySlug(product.duongDanSlug()).chietKhauSoLuong();
    }
}
