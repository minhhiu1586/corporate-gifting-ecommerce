package vn.quatangviet.backend.repository.order;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import vn.quatangviet.backend.model.entity.BanNhapDatHang;

import java.time.LocalDateTime;
import java.util.Optional;

public interface BanNhapDatHangRepository extends JpaRepository<BanNhapDatHang, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<BanNhapDatHang> findLockedByMaNguoiDung(Long userId);

    @Modifying
    @Query("delete from BanNhapDatHang d where d.maNguoiDung = :userId")
    void deleteForUser(Long userId);

    @Modifying
    @Query("delete from BanNhapDatHang d where d.hetHanLuc <= :now")
    int deleteExpired(LocalDateTime now);
}
