package vn.quatangviet.backend.repository.premium;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import vn.quatangviet.backend.model.entity.GiaoDichPremium;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface GiaoDichPremiumRepository extends JpaRepository<GiaoDichPremium, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<GiaoDichPremium> findLockedById(Long id);

    @Query("select max(p.hetHanLuc) from GiaoDichPremium p where p.nguoiDung.maNguoiDung = :userId")
    LocalDateTime latestExpiry(Long userId);

    @Query("""
            select p.id from GiaoDichPremium p
            where p.nguoiDung.maNguoiDung = :userId and p.thanhToanLuc is null
              and p.hanThanhToan > :now order by p.id desc limit 1
            """)
    Optional<Long> pendingId(Long userId, LocalDateTime now);

    @Query("""
            select p.id from GiaoDichPremium p
            where p.daNhac = false and p.hetHanLuc > :now and p.hetHanLuc < :until
              and not exists (select 1 from GiaoDichPremium n
                where n.nguoiDung = p.nguoiDung and n.hetHanLuc > p.hetHanLuc)
            """)
    List<Long> remindersDue(LocalDateTime now, LocalDateTime until);
}
