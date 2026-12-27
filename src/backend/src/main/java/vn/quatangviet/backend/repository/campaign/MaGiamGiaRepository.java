package vn.quatangviet.backend.repository.campaign;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.MaGiamGia;

import java.time.LocalDateTime;
import java.util.List;

public interface MaGiamGiaRepository extends JpaRepository<MaGiamGia, Long> {

    List<MaGiamGia> findByChienDichMua_MaChienDichAndTrangThaiTrueAndNgayHetHanAfterOrderByNgayHetHanAsc(
            Long maChienDich,
            LocalDateTime now);
}
