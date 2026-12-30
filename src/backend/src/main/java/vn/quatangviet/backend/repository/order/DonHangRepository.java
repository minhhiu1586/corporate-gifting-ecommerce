package vn.quatangviet.backend.repository.order;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Limit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.TrangThaiDon;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface DonHangRepository extends JpaRepository<DonHang, Long>, JpaSpecificationExecutor<DonHang> {

    Optional<DonHang> findBySoDonHangIgnoreCase(String soDonHang);

    boolean existsBySoDonHangIgnoreCase(String soDonHang);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<DonHang> findLockedBySoDonHang(String soDonHang);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<DonHang> findLockedByMaDonHang(Long maDonHang);

    @Query("""
            select d.maDonHang from DonHang d
            where d.trangThai = vn.quatangviet.backend.model.entity.TrangThaiDon.PENDING
              and d.ngayTao <= :cutoff and d.maDonHang > :afterId
            order by d.maDonHang
            """)
    List<Long> findExpiredOrderIds(@Param("cutoff") LocalDateTime cutoff, @Param("afterId") Long afterId, Limit limit);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select d from DonHang d where d.maDonHang = (
                select t.donHang.maDonHang from ThanhToan t where t.maGiaoDich = :code
            )
            """)
    Optional<DonHang> lockByPaymentCode(@Param("code") String code);

    Page<DonHang> findByNguoiDung_MaNguoiDungOrderByNgayTaoDesc(Long maNguoiDung, Pageable pageable);

    Page<DonHang> findByNguoiDung_MaNguoiDungAndTrangThaiOrderByNgayTaoDesc(
            Long maNguoiDung,
            TrangThaiDon trangThai,
            Pageable pageable);

    @Query("""
            select count(d) from DonHang d
            where d.nguoiDung.maNguoiDung = :userId and d.huyTuDong = false
              and d.trangThai = vn.quatangviet.backend.model.entity.TrangThaiDon.CANCELLED
              and d.thoiDiemHuy > :since
            """)
    long countCustomerCancellations(@Param("userId") Long userId, @Param("since") LocalDateTime since);
}
