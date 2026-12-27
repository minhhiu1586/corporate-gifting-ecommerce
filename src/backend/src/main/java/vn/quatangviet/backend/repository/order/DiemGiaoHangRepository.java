package vn.quatangviet.backend.repository.order;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.DiemGiaoHang;

import java.util.List;

public interface DiemGiaoHangRepository extends JpaRepository<DiemGiaoHang, Long> {

    List<DiemGiaoHang> findByDonHang_MaDonHangOrderByMaDiemGiaoAsc(Long maDonHang);
}
