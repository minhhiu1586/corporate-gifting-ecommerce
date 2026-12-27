package vn.quatangviet.backend.repository.campaign;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.quatangviet.backend.model.entity.MaGiamGia;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface MaGiamGiaRepository extends JpaRepository<MaGiamGia, Long> {

    Optional<MaGiamGia> findByMaCodeIgnoreCase(String maCode);

    boolean existsByMaCodeIgnoreCase(String maCode);

    List<MaGiamGia> findByChienDichMua_MaChienDichAndTrangThaiTrueAndNgayHetHanAfterOrderByNgayHetHanAsc(
            Long maChienDich,
            LocalDateTime now);

    @Modifying
    @Query("UPDATE MaGiamGia v SET v.soLuotDaDung = v.soLuotDaDung + 1 WHERE v.maVoucher = :id AND v.soLuotDaDung < v.soLuotToiDa")
    int incrementUsageIfAvailable(@Param("id") Long id);

    @Modifying
    @Query("UPDATE MaGiamGia v SET v.soLuotDaDung = v.soLuotDaDung - 1 WHERE v.maVoucher = :id AND v.soLuotDaDung > 0")
    int decrementUsageIfPositive(@Param("id") Long id);
}
