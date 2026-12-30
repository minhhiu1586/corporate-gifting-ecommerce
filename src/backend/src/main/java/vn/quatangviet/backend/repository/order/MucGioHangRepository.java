package vn.quatangviet.backend.repository.order;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.MucGioHang;

import java.time.LocalDateTime;
import java.util.List;

public interface MucGioHangRepository extends JpaRepository<MucGioHang, Long> {

    @EntityGraph(attributePaths = {"hopQua", "thietKeCaNhan"})
    List<MucGioHang> findByNguoiDung_MaNguoiDungOrderByMaMucGioHangAsc(Long userId);

    List<MucGioHang> findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(Long maNguoiDung);

    @Query("""
            select m.nguoiDung.maNguoiDung from MucGioHang m
            group by m.nguoiDung.maNguoiDung
            having max(m.ngayCapNhat) <= :cutoff
               and sum(case when m.daGuiNhacBoQuen = false then 1 else 0 end) > 0
            """)
    List<Long> abandonedCartOwners(LocalDateTime cutoff);
}
