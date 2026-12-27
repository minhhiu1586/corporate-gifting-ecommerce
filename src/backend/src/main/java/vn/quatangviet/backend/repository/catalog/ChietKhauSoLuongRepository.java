package vn.quatangviet.backend.repository.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.ChietKhauSoLuong;

import java.util.List;

public interface ChietKhauSoLuongRepository extends JpaRepository<ChietKhauSoLuong, Long> {

    List<ChietKhauSoLuong> findByHopQua_MaHopQuaAndTrangThaiTrueOrderBySoLuongToiThieuAsc(Long maHopQua);

    void deleteByHopQua_MaHopQua(Long maHopQua);
}
