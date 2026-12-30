package vn.quatangviet.backend.repository.marketing;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.SuKienDaLuu;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface SuKienDaLuuRepository extends JpaRepository<SuKienDaLuu, Long> {

    List<SuKienDaLuu> findByNguoiDung_MaNguoiDungAndTrangThaiTrueOrderByNgayDienRaAsc(Long maNguoiDung);

    @Query("select e.maSuKien from SuKienDaLuu e where e.trangThai = true")
    List<Long> activeIds();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<SuKienDaLuu> findLockedByMaSuKienAndTrangThaiTrue(Long id);
}
