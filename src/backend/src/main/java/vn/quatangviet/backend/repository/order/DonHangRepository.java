package vn.quatangviet.backend.repository.order;

import jakarta.persistence.LockModeType;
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
import java.util.Optional;

public interface DonHangRepository extends JpaRepository<DonHang, Long>, JpaSpecificationExecutor<DonHang> {

    Optional<DonHang> findBySoDonHangIgnoreCase(String soDonHang);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<DonHang> findLockedBySoDonHang(String soDonHang);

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

    long countByNguoiDung_MaNguoiDungAndTrangThaiAndThoiDiemHuyAfter(
            Long maNguoiDung,
            TrangThaiDon trangThai,
            LocalDateTime since);
}
