package vn.quatangviet.backend.repository.order;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.quatangviet.backend.model.entity.DiemGiaoHang;

import java.util.List;

public interface DiemGiaoHangRepository extends JpaRepository<DiemGiaoHang, Long> {

    List<DiemGiaoHang> findByDonHang_MaDonHangOrderByMaDiemGiaoAsc(Long maDonHang);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE DiemGiaoHang d SET d.trangThaiGiao = :status WHERE d.donHang.maDonHang = :orderId")
    int updateStatusByOrderId(@Param("orderId") Long orderId, @Param("status") String status);
}
