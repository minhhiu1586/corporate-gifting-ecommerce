package vn.quatangviet.backend.repository.order;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.ChiTietDon;

import java.util.List;

public interface ChiTietDonRepository extends JpaRepository<ChiTietDon, Long> {

    List<ChiTietDon> findByDonHang_MaDonHangOrderByMaDongDonAsc(Long maDonHang);
}
