package vn.quatangviet.backend.repository.order;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.MucGioHang;

import java.time.LocalDateTime;
import java.util.List;

public interface MucGioHangRepository extends JpaRepository<MucGioHang, Long> {

    @EntityGraph(attributePaths = {"hopQua", "thietKeCaNhan"})
    List<MucGioHang> findByNguoiDung_MaNguoiDungOrderByMaMucGioHangAsc(Long userId);

    List<MucGioHang> findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(Long maNguoiDung);

    List<MucGioHang> findByDaGuiNhacBoQuenFalseAndNgayCapNhatBefore(LocalDateTime cutoff);
}
