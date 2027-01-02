package vn.quatangviet.backend.repository.campaign;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.quatangviet.backend.model.entity.MaGiamGia;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface MaGiamGiaRepository extends JpaRepository<MaGiamGia, Long> {

    Optional<MaGiamGia> findByMaCodeIgnoreCase(String maCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<MaGiamGia> findLockedByMaCodeIgnoreCase(String maCode);

    boolean existsByMaCodeIgnoreCase(String maCode);

    @Query("""
            SELECT v FROM MaGiamGia v
            WHERE v.chienDichMua.maChienDich = :campaignId AND v.trangThai = true
              AND v.ngayBatDau <= :now AND v.ngayHetHan > :now
              AND v.soLuotDaDung < v.soLuotToiDa
            ORDER BY v.ngayHetHan
            """)
    List<MaGiamGia> findAvailableForCampaign(@Param("campaignId") Long campaignId, @Param("now") LocalDateTime now);

    @Query("""
            SELECT v FROM MaGiamGia v
            WHERE v.trangThai = true
              AND v.ngayBatDau <= :now AND v.ngayHetHan > :now
              AND v.soLuotDaDung < v.soLuotToiDa
            ORDER BY v.donToiThieu ASC, v.ngayHetHan ASC
            """)
    List<MaGiamGia> findAvailable(@Param("now") LocalDateTime now);

    @Modifying
    @Query("UPDATE MaGiamGia v SET v.soLuotDaDung = v.soLuotDaDung + 1 WHERE v.maVoucher = :id AND v.soLuotDaDung < v.soLuotToiDa")
    int incrementUsageIfAvailable(@Param("id") Long id);

    @Modifying
    @Query("UPDATE MaGiamGia v SET v.soLuotDaDung = v.soLuotDaDung - 1 WHERE v.maVoucher = :id AND v.soLuotDaDung > 0")
    int decrementUsageIfPositive(@Param("id") Long id);
}
