package vn.quatangviet.backend.repository.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.DanhMuc;

import java.util.List;
import java.util.Optional;

public interface DanhMucRepository extends JpaRepository<DanhMuc, Long> {

    List<DanhMuc> findByTrangThaiTrueOrderByThuTuHienThiAscMaDanhMucAsc();

    List<DanhMuc> findByTrangThaiTrueAndDipLeIgnoreCaseOrderByThuTuHienThiAscMaDanhMucAsc(String dipLe);

    Optional<DanhMuc> findByDuongDanSlug(String duongDanSlug);
}
