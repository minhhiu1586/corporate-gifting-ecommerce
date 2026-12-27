package vn.quatangviet.backend.repository.order;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.ThanhToan;

import java.util.Optional;

public interface ThanhToanRepository extends JpaRepository<ThanhToan, Long> {

    Optional<ThanhToan> findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(Long maDonHang);

    Optional<ThanhToan> findByMaGiaoDichIgnoreCase(String maGiaoDich);
}
