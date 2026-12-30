package vn.quatangviet.backend.service.catalog;


import vn.quatangviet.backend.service.auth.SecurityAuditService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.CatalogMapper;
import vn.quatangviet.backend.mapper.SlugGenerator;
import vn.quatangviet.backend.model.dto.catalog.AdminProductCreateRequest;
import vn.quatangviet.backend.model.dto.catalog.AdminProductResponse;
import vn.quatangviet.backend.model.dto.catalog.AdminProductUpdateRequest;
import vn.quatangviet.backend.model.dto.catalog.QuantityDiscountDto;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminProductServiceTest {

    @Mock
    private HopQuaRepository products;

    @Mock
    private DanhMucRepository categories;

    @Mock
    private ChietKhauSoLuongRepository discounts;

    @Mock
    private NguoiDungRepository users;

    @Mock
    private SecurityAuditService auditService;

    private AdminProductService adminProductService;

    @BeforeEach
    void setUp() {
        ObjectMapper objectMapper = new ObjectMapper();
        adminProductService = new AdminProductService(
                products,
                categories,
                discounts,
                users,
                auditService,
                new CatalogMapper(objectMapper),
                new SlugGenerator(),
                objectMapper
        );
    }

    @Test
    void createProduct_validRequest_savesProductTiersAndAuditLog() {
        DanhMuc category = new DanhMuc();
        category.setMaDanhMuc(1L);
        NguoiDung admin = new NguoiDung();
        admin.setMaNguoiDung(99L);

        when(categories.findById(1L)).thenReturn(Optional.of(category));
        when(products.existsByMaSkuIgnoreCase("HQ-TET-99")).thenReturn(false);
        when(products.existsByDuongDanSlugIgnoreCase("hop-qua-tet-doan-vien")).thenReturn(false);
        when(products.save(any(HopQua.class))).thenAnswer(inv -> {
            HopQua hq = inv.getArgument(0);
            hq.setMaHopQua(50L);
            return hq;
        });
        when(users.findById(99L)).thenReturn(Optional.of(admin));

        AdminProductCreateRequest request = new AdminProductCreateRequest(
                1L, "hq-tet-99", "Hộp Quà Tết Đoàn Viên", null,
                "Mô tả ngắn", "Mô tả chi tiết", null,
                new BigDecimal("950000"), new BigDecimal("1100000"),
                100, 1500, true, null, null,
                List.of(
                        new QuantityDiscountDto(10, new BigDecimal("5.00")),
                        new QuantityDiscountDto(30, new BigDecimal("10.00"))
                ), null
        );

        AdminProductResponse response = adminProductService.createProduct(request, 99L, "127.0.0.1");

        assertEquals(50L, response.maHopQua());
        assertEquals("HQ-TET-99", response.maSku());
        assertEquals("hop-qua-tet-doan-vien", response.duongDanSlug());
        verify(discounts).saveAll(anyList());
        verify(auditService).recordEvent(
                eq(admin), eq("ADMIN_ACTION"), eq("LOW"),
                eq("/api/v1/admin/products"), eq("127.0.0.1"), contains("HQ-TET-99"));
    }

    @Test
    void createProduct_duplicateSku_throwsConflict() {
        when(categories.findById(1L)).thenReturn(Optional.of(new DanhMuc()));
        when(products.existsByMaSkuIgnoreCase("HQ-DUP")).thenReturn(true);

        AdminProductCreateRequest request = new AdminProductCreateRequest(
                1L, "HQ-DUP", "Hộp Quà", null, null, null, null,
                new BigDecimal("500000"), null, 10, null, true, null, null, null, null);

        AppException ex = assertThrows(AppException.class,
                () -> adminProductService.createProduct(request, 99L, "127.0.0.1"));
        assertEquals(ErrorCode.DUPLICATE_SKU, ex.getErrorCode());
        assertEquals(ex.getMessage(), ex.getFields().get("maSku"));
    }

    @Test
    void createProduct_duplicateDiscountTierQty_throwsBadRequest() {
        when(categories.findById(1L)).thenReturn(Optional.of(new DanhMuc()));
        when(products.existsByMaSkuIgnoreCase("HQ-NEW")).thenReturn(false);
        when(products.existsByDuongDanSlugIgnoreCase("hop-qua-moi")).thenReturn(false);

        AdminProductCreateRequest request = new AdminProductCreateRequest(
                1L, "HQ-NEW", "Hộp Quà Mới", null, null, null, null,
                new BigDecimal("500000"), null, 10, null, true, null, null,
                List.of(
                        new QuantityDiscountDto(10, new BigDecimal("5.00")),
                        new QuantityDiscountDto(10, new BigDecimal("8.00"))
                ), null);

        AppException ex = assertThrows(AppException.class,
                () -> adminProductService.createProduct(request, 99L, "127.0.0.1"));
        assertEquals(ErrorCode.INVALID_DISCOUNT_TIERS, ex.getErrorCode());
        assertEquals(ex.getMessage(), ex.getFields().get("chietKhauSoLuong[1].minQty"));
    }

    @Test
    void updateProduct_priceChanged_logsMediumSeverityAudit() {
        HopQua existing = new HopQua();
        existing.setMaHopQua(20L);
        existing.setMaSku("HQ-20");
        existing.setTenHopQua("Hộp Cũ");
        existing.setDuongDanSlug("hop-cu");
        existing.setGiaCoBan(new BigDecimal("500000"));
        existing.setTrangThai("ACTIVE");

        when(products.findForUpdateByMaHopQua(20L)).thenReturn(Optional.of(existing));
        when(products.save(any(HopQua.class))).thenAnswer(inv -> inv.getArgument(0));
        when(users.findById(99L)).thenReturn(Optional.empty());

        AdminProductUpdateRequest request = new AdminProductUpdateRequest(
                null, null, null, null, null, null, null,
                new BigDecimal("550000"), null, 80, null, null, null, null, null, null);

        AdminProductResponse response = adminProductService.updateProduct(20L, request, 99L, "10.0.0.1");

        assertEquals(20L, response.maHopQua());
        assertEquals(new BigDecimal("550000"), existing.getGiaCoBan());
        verify(auditService).recordEvent(
                eq(null), eq("ADMIN_ACTION"), eq("MEDIUM"),
                eq("/api/v1/admin/products/20"), eq("10.0.0.1"), contains("HQ-20"));
    }
}
