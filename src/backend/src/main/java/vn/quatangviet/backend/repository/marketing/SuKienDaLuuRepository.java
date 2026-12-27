package vn.quatangviet.backend.repository.marketing;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.SuKienDaLuu;

import java.util.List;

public interface SuKienDaLuuRepository extends JpaRepository<SuKienDaLuu, Long> {

    List<SuKienDaLuu> findByNguoiDung_MaNguoiDungAndTrangThaiTrueOrderByNgayDienRaAsc(Long maNguoiDung);

    List<SuKienDaLuu> findByTrangThaiTrue();
}
