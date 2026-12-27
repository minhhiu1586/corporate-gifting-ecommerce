package vn.quatangviet.backend.service.catalog;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.mapper.CatalogMapper;
import vn.quatangviet.backend.model.dto.catalog.CategoryResponse;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;

import java.util.List;

@Service
public class CategoryService {

    private final DanhMucRepository categories;
    private final CatalogMapper mapper;

    public CategoryService(DanhMucRepository categories, CatalogMapper mapper) {
        this.categories = categories;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getActiveCategories(String dipLe) {
        List<DanhMuc> found = (dipLe == null || dipLe.isBlank())
                ? categories.findByTrangThaiTrueOrderByThuTuHienThiAscMaDanhMucAsc()
                : categories.findByTrangThaiTrueAndDipLeIgnoreCaseOrderByThuTuHienThiAscMaDanhMucAsc(dipLe.trim());
        return found.stream().map(mapper::toCategoryResponse).toList();
    }
}
