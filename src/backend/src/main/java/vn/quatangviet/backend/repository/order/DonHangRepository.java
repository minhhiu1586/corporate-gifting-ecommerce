package vn.quatangviet.backend.repository.order;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.TrangThaiDon;

import java.time.LocalDateTime;
import java.util.Optional;

public interface DonHangRepository extends JpaRepository<DonHang, Long>, JpaSpecificationExecutor<DonHang> {

    Optional<DonHang> findBySoDonHangIgnoreCase(String soDonHang);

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
