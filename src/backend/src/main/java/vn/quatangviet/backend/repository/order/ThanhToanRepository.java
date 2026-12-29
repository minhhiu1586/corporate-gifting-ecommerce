package vn.quatangviet.backend.repository.order;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import vn.quatangviet.backend.model.entity.ThanhToan;

import java.util.List;
import java.util.Optional;

public interface ThanhToanRepository extends JpaRepository<ThanhToan, Long> {

    List<ThanhToan> findByDonHang_MaDonHangOrderByMaThanhToanAsc(Long maDonHang);

    Optional<ThanhToan> findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(Long maDonHang);

    List<ThanhToan> findByDonHang_MaDonHangAndTrangThai(Long maDonHang, String trangThai);

    Optional<ThanhToan> findFirstByDonHang_MaDonHangAndTrangThaiOrderByNgayTaoDesc(Long maDonHang, String trangThai);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<ThanhToan> findByMaGiaoDich(String maGiaoDich);
}
