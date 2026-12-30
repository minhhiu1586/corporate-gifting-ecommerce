package vn.quatangviet.backend.service.catalog;


import vn.quatangviet.backend.service.auth.SecurityAuditService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.CatalogMapper;
import vn.quatangviet.backend.mapper.SlugGenerator;
import vn.quatangviet.backend.model.dto.catalog.AdminProductCreateRequest;
import vn.quatangviet.backend.model.dto.catalog.AdminProductResponse;
import vn.quatangviet.backend.model.dto.catalog.AdminProductUpdateRequest;
import vn.quatangviet.backend.model.dto.catalog.QuantityDiscountDto;
import vn.quatangviet.backend.model.entity.ChietKhauSoLuong;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

@Service
public class AdminProductService {

    private static final List<QuantityDiscountDto> DEFAULT_DISCOUNT_TIERS = List.of(
            new QuantityDiscountDto(10, BigDecimal.valueOf(5)),
            new QuantityDiscountDto(30, BigDecimal.TEN),
            new QuantityDiscountDto(100, BigDecimal.valueOf(15))
    );

    private final HopQuaRepository products;
    private final DanhMucRepository categories;
    private final ChietKhauSoLuongRepository discounts;
    private final NguoiDungRepository users;
    private final SecurityAuditService auditService;
    private final CatalogMapper mapper;
    private final SlugGenerator slugGenerator;
    private final ObjectMapper objectMapper;

    public AdminProductService(
            HopQuaRepository products,
            DanhMucRepository categories,
            ChietKhauSoLuongRepository discounts,
            NguoiDungRepository users,
            SecurityAuditService auditService,
            CatalogMapper mapper,
            SlugGenerator slugGenerator,
            ObjectMapper objectMapper) {
        this.products = products;
        this.categories = categories;
        this.discounts = discounts;
        this.users = users;
        this.auditService = auditService;
        this.mapper = mapper;
        this.slugGenerator = slugGenerator;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public AdminProductResponse createProduct(
            AdminProductCreateRequest request,
            Long adminId,
            String clientIp) {
        validatePrices(request.giaCoBan(), request.giaNiemYet());
        DanhMuc category = categories.findById(request.maDanhMuc())
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));

        String sku = request.maSku().trim().toUpperCase(Locale.ROOT);
        if (products.existsByMaSkuIgnoreCase(sku)) {
            throw AppException.forField(ErrorCode.DUPLICATE_SKU, "maSku");
        }

        String slug = resolveSlug(request.duongDanSlug(), request.tenHopQua());
        if (products.existsByDuongDanSlugIgnoreCase(slug)) {
            throw AppException.forField(ErrorCode.DUPLICATE_SLUG, "duongDanSlug");
        }

        List<QuantityDiscountDto> tiers = Objects.requireNonNullElse(request.chietKhauSoLuong(), DEFAULT_DISCOUNT_TIERS);
        validateDiscountTiers(tiers);

        HopQua product = new HopQua();
        product.setDanhMuc(category);
        product.setMaSku(sku);
        product.setTenHopQua(request.tenHopQua().trim());
        product.setDuongDanSlug(slug);
        product.setMoTaNgan(trimToNull(request.moTaNgan()));
        product.setMoTaChiTiet(trimToNull(request.moTaChiTiet()));
        product.setThanhPhanCombo(serializeCombo(request.thanhPhanCombo()));
        product.setGiaCoBan(request.giaCoBan());
        product.setGiaNiemYet(request.giaNiemYet());
        product.setTonKho(request.tonKho());
        product.setTrongLuongGram(request.trongLuongGram());
        product.setChoPhepCaNhanHoa(request.choPhepCaNhanHoa() == null || request.choPhepCaNhanHoa());
        product.setAnhDaiDienUrl(trimToNull(request.anhDaiDienUrl()));
        product.setTrangThai(request.trangThai() == null || request.trangThai().isBlank()
                ? "ACTIVE"
                : request.trangThai().trim().toUpperCase(Locale.ROOT));

        RecipientLabels.apply(product, request.doiTuongNhan());
        HopQua saved = products.save(product);
        saveDiscountTiers(saved, tiers);

        recordAdminAction(
                adminId,
                "LOW",
                "/api/v1/admin/products",
                clientIp,
                "Tạo hộp quà " + saved.getMaSku() + " (ID=" + saved.getMaHopQua() + ")"
        );
        return mapper.toAdminProductResponse(saved);
    }

    @Transactional
    public AdminProductResponse updateProduct(
            Long productId,
            AdminProductUpdateRequest request,
            Long adminId,
            String clientIp) {
        HopQua product = products.findForUpdateByMaHopQua(productId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));

        validatePrices(request.giaCoBan(), request.giaNiemYet());
        boolean priceChanged = false;

        if (request.maDanhMuc() != null) {
            DanhMuc category = categories.findById(request.maDanhMuc())
                    .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));
            product.setDanhMuc(category);
        }
        if (request.maSku() != null && !request.maSku().isBlank()) {
            String sku = request.maSku().trim().toUpperCase(Locale.ROOT);
            if (products.existsByMaSkuIgnoreCaseAndMaHopQuaNot(sku, productId)) {
                throw AppException.forField(ErrorCode.DUPLICATE_SKU, "maSku");
            }
            product.setMaSku(sku);
        }
        if (request.tenHopQua() != null && !request.tenHopQua().isBlank()) {
            product.setTenHopQua(request.tenHopQua().trim());
        }
        if (request.duongDanSlug() != null && !request.duongDanSlug().isBlank()) {
            String slug = resolveSlug(request.duongDanSlug(), product.getTenHopQua());
            if (products.existsByDuongDanSlugIgnoreCaseAndMaHopQuaNot(slug, productId)) {
                throw AppException.forField(ErrorCode.DUPLICATE_SLUG, "duongDanSlug");
            }
            product.setDuongDanSlug(slug);
        }
        if (request.moTaNgan() != null) {
            product.setMoTaNgan(trimToNull(request.moTaNgan()));
        }
        if (request.moTaChiTiet() != null) {
            product.setMoTaChiTiet(trimToNull(request.moTaChiTiet()));
        }
        if (request.thanhPhanCombo() != null) {
            product.setThanhPhanCombo(serializeCombo(request.thanhPhanCombo()));
        }
        if (request.giaCoBan() != null) {
            priceChanged = !Objects.equals(product.getGiaCoBan(), request.giaCoBan());
            product.setGiaCoBan(request.giaCoBan());
        }
        if (request.giaNiemYet() != null) {
            product.setGiaNiemYet(request.giaNiemYet());
        }
        if (request.tonKho() != null) {
            product.setTonKho(request.tonKho());
        }
        if (request.trongLuongGram() != null) {
            product.setTrongLuongGram(request.trongLuongGram());
        }
        if (request.choPhepCaNhanHoa() != null) {
            product.setChoPhepCaNhanHoa(request.choPhepCaNhanHoa());
        }
        if (request.anhDaiDienUrl() != null) {
            product.setAnhDaiDienUrl(trimToNull(request.anhDaiDienUrl()));
        }
        if (request.trangThai() != null && !request.trangThai().isBlank()) {
            product.setTrangThai(request.trangThai().trim().toUpperCase(Locale.ROOT));
        }

        RecipientLabels.apply(product, request.doiTuongNhan());
        HopQua saved = products.save(product);

        if (request.chietKhauSoLuong() != null) {
            validateDiscountTiers(request.chietKhauSoLuong());
            discounts.deleteByHopQua_MaHopQua(saved.getMaHopQua());
            discounts.flush();
            saveDiscountTiers(saved, request.chietKhauSoLuong());
        }

        recordAdminAction(
                adminId,
                priceChanged ? "MEDIUM" : "LOW",
                "/api/v1/admin/products/" + productId,
                clientIp,
                "Cập nhật hộp quà " + saved.getMaSku() + " (ID=" + saved.getMaHopQua() + ")"
        );
        return mapper.toAdminProductResponse(saved);
    }

    private String resolveSlug(String requestedSlug, String fallbackName) {
        String raw = (requestedSlug != null && !requestedSlug.isBlank()) ? requestedSlug : fallbackName;
        String slug = slugGenerator.toSlug(raw);
        if ("recommendations".equals(slug)) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "duongDanSlug",
                    "Vui lòng chọn đường dẫn sản phẩm khác");
        }
        if (slug.isBlank()) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "duongDanSlug",
                    "Đường dẫn cần có chữ hoặc số");
        }
        return slug;
    }

    private String serializeCombo(JsonNode combo) {
        if (combo == null || combo.isNull()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(combo);
        } catch (JsonProcessingException ex) {
            throw new AppException(ErrorCode.INVALID_COMBO_JSON);
        }
    }

    private void validatePrices(BigDecimal base, BigDecimal listed) {
        validatePrice("giaCoBan", base);
        validatePrice("giaNiemYet", listed);
    }

    private void validatePrice(String field, BigDecimal value) {
        if (value != null && (value.signum() <= 0 || value.stripTrailingZeros().scale() > 0
                || value.compareTo(BigDecimal.TEN.pow(10)) >= 0)) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, field,
                    "Nhập số đồng nguyên dương, tối đa 10 chữ số");
        }
    }

    private void validateDiscountTiers(List<QuantityDiscountDto> tiers) {
        Set<Integer> seenQuantities = new HashSet<>();
        for (int i = 0; i < tiers.size(); i++) {
            if (!seenQuantities.add(tiers.get(i).minQty())) {
                throw AppException.forField(ErrorCode.INVALID_DISCOUNT_TIERS,
                        "chietKhauSoLuong[" + i + "].minQty", "Số lượng này đã có mức giảm");
            }
        }
    }

    private void saveDiscountTiers(HopQua product, List<QuantityDiscountDto> tiers) {
        if (tiers.isEmpty()) {
            return;
        }
        List<ChietKhauSoLuong> entities = tiers.stream().map(tier -> {
            ChietKhauSoLuong entity = new ChietKhauSoLuong();
            entity.setHopQua(product);
            entity.setSoLuongToiThieu(tier.minQty());
            entity.setPhanTramGiam(tier.percent());
            entity.setTrangThai(true);
            return entity;
        }).toList();
        discounts.saveAll(entities);
    }

    private void recordAdminAction(Long adminId, String severity, String endpoint, String clientIp, String details) {
        NguoiDung admin = adminId != null ? users.findById(adminId).orElse(null) : null;
        auditService.recordEvent(admin, "ADMIN_ACTION", severity, endpoint, clientIp, details);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
