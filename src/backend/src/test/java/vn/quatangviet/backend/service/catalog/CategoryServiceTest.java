package vn.quatangviet.backend.service.catalog;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.mapper.CatalogMapper;
import vn.quatangviet.backend.model.dto.catalog.CategoryResponse;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private DanhMucRepository categories;

    private CategoryService categoryService;

    @BeforeEach
    void setUp() {
        categoryService = new CategoryService(categories, new CatalogMapper(new ObjectMapper()));
    }

    @Test
    void getActiveCategories_withoutFilter_returnsAllActiveOrdered() {
        DanhMuc tet = createCategory(1L, "Quà Tết 2027", "qua-tet-2027", "TET", 1);
        when(categories.findByTrangThaiTrueOrderByThuTuHienThiAscMaDanhMucAsc())
                .thenReturn(List.of(tet));

        List<CategoryResponse> result = categoryService.getActiveCategories(null);

        assertEquals(1, result.size());
        assertEquals("qua-tet-2027", result.get(0).duongDanSlug());
        verify(categories).findByTrangThaiTrueOrderByThuTuHienThiAscMaDanhMucAsc();
    }

    @Test
    void getActiveCategories_withDipLe_filtersByOccasion() {
        DanhMuc noel = createCategory(2L, "Quà Giáng Sinh", "qua-giang-sinh", "NOEL", 2);
        when(categories.findByTrangThaiTrueAndDipLeIgnoreCaseOrderByThuTuHienThiAscMaDanhMucAsc("NOEL"))
                .thenReturn(List.of(noel));

        List<CategoryResponse> result = categoryService.getActiveCategories("  NOEL  ");

        assertEquals(1, result.size());
        assertEquals("NOEL", result.get(0).dipLe());
        verify(categories).findByTrangThaiTrueAndDipLeIgnoreCaseOrderByThuTuHienThiAscMaDanhMucAsc("NOEL");
    }

    private DanhMuc createCategory(Long id, String name, String slug, String dipLe, int order) {
        DanhMuc dm = new DanhMuc();
        dm.setMaDanhMuc(id);
        dm.setTenDanhMuc(name);
        dm.setDuongDanSlug(slug);
        dm.setDipLe(dipLe);
        dm.setThuTuHienThi(order);
        dm.setTrangThai(true);
        return dm;
    }
}
