package vn.quatangviet.backend.repository.order;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.MucGioHang;

import java.time.LocalDateTime;
import java.util.List;

public interface MucGioHangRepository extends JpaRepository<MucGioHang, Long> {

    List<MucGioHang> findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(Long maNguoiDung);

    List<MucGioHang> findByDaGuiNhacBoQuenFalseAndNgayCapNhatBefore(LocalDateTime cutoff);
}
