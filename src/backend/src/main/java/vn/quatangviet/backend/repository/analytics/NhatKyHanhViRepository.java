package vn.quatangviet.backend.repository.analytics;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.quatangviet.backend.model.dto.analytics.AnalyticsEventRow;
import vn.quatangviet.backend.model.dto.analytics.VerifiedPurchase;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.NhatKyHanhVi;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface NhatKyHanhViRepository extends JpaRepository<NhatKyHanhVi, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<NhatKyHanhVi> findFirstByMaPhienOrderByThoiDiemAscMaLogAsc(String sessionId);

    Optional<NhatKyHanhVi> findFirstByMaPhienOrderByThoiDiemDescMaLogDesc(String sessionId);

    Optional<NhatKyHanhVi> findFirstByMaPhienAndNguoiDungIsNotNullOrderByThoiDiemAscMaLogAsc(String sessionId);

    Optional<NhatKyHanhVi> findFirstByLoaiSuKienAndMaDoiTuongOrderByMaLogAsc(String eventType, Long objectId);

    // Keep analytics reads/locks here; do not change the order/payment module's repositories.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from DonHang d join fetch d.nguoiDung where d.maDonHang = :id")
    Optional<DonHang> lockOrder(@Param("id") Long id);

    @Query("""
        select new vn.quatangviet.backend.model.dto.analytics.VerifiedPurchase(
            d.maDonHang, d.nguoiDung.maNguoiDung, d.tongThanhToan, t.thoiDiemThanhToan)
        from ThanhToan t join t.donHang d
        where d.maDonHang in :ids
          and d.trangThai in (vn.quatangviet.backend.model.entity.TrangThaiDon.PAID,
              vn.quatangviet.backend.model.entity.TrangThaiDon.PREPARING,
              vn.quatangviet.backend.model.entity.TrangThaiDon.SHIPPING,
              vn.quatangviet.backend.model.entity.TrangThaiDon.DELIVERED)
          and t.trangThai = 'PAID' and t.chuKyHmacHopLe = true
          and t.donViTienTe = 'VND'
          and t.soTien = d.tongThanhToan and t.thoiDiemThanhToan is not null
        """)
    List<VerifiedPurchase> findVerifiedPurchases(@Param("ids") Collection<Long> ids);

    @Query("""
        select new vn.quatangviet.backend.model.dto.analytics.AnalyticsEventRow(
            e.maLog, e.maPhien, e.loaiSuKien, e.maDoiTuong, u.maNguoiDung,
            e.utmSource, e.utmMedium, e.utmCampaign, e.thoiDiem)
        from NhatKyHanhVi e left join e.nguoiDung u
        where e.thoiDiem >= :from and e.thoiDiem < :to
        order by e.thoiDiem, e.maLog
        """)
    List<AnalyticsEventRow> findAnalysisRows(@Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);
}
