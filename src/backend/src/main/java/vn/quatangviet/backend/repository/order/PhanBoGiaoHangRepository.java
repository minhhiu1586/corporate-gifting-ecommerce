package vn.quatangviet.backend.repository.order;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.quatangviet.backend.model.entity.PhanBoGiaoHang;

import java.util.List;

public interface PhanBoGiaoHangRepository extends JpaRepository<PhanBoGiaoHang, Long> {

    @Query("""
            select p from PhanBoGiaoHang p
            where p.diemGiao.donHang.maDonHang = :orderId and p.dongDon.donHang.maDonHang = :orderId
            order by p.diemGiao.maDiemGiao, p.dongDon.maDongDon
            """)
    List<PhanBoGiaoHang> findForOrder(@Param("orderId") Long orderId);
}
