package vn.quatangviet.backend.repository.order;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.MucGioHang;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface MucGioHangRepository extends JpaRepository<MucGioHang, Long> {

    List<MucGioHang> findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(Long maNguoiDung);

    List<MucGioHang> findByDaGuiNhacBoQuenFalseAndNgayCapNhatBefore(LocalDateTime cutoff);

    Optional<MucGioHang> findByNguoiDung_MaNguoiDungAndHopQua_MaHopQuaAndThietKeCaNhan_MaThietKe(
            Long maNguoiDung,
            Long maHopQua,
            Long maThietKe);

    Optional<MucGioHang> findByNguoiDung_MaNguoiDungAndHopQua_MaHopQuaAndThietKeCaNhanIsNull(
            Long maNguoiDung,
            Long maHopQua);

    void deleteByNguoiDung_MaNguoiDung(Long maNguoiDung);
}
