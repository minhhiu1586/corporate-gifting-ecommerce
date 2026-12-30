package vn.quatangviet.backend.repository.catalog;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.model.dto.catalog.GiftCandidate;

import java.util.List;
import java.util.Optional;

public interface HopQuaRepository extends JpaRepository<HopQua, Long>, JpaSpecificationExecutor<HopQua> {

    @Query("""
            select new vn.quatangviet.backend.model.dto.catalog.GiftCandidate(
                h.maHopQua, h.tenHopQua, h.duongDanSlug, h.anhDaiDienUrl, h.giaCoBan, tier.phanTramGiam,
                (select coalesce(sum(l.soLuong), 0L) from ChiTietDon l
                 where l.hopQua = h and l.donHang.trangThai = :delivered),
                (select avg(r.soSao) from DanhGiaHopQua r where r.hopQua = h and r.biAn = false),
                (select count(r) from DanhGiaHopQua r where r.hopQua = h and r.biAn = false))
            from HopQua h join h.danhMuc c
            left join ChietKhauSoLuong tier on tier.hopQua = h and tier.trangThai = true
                and tier.soLuongToiThieu = (select max(t.soLuongToiThieu) from ChietKhauSoLuong t
                    where t.hopQua = h and t.trangThai = true and t.soLuongToiThieu <= :quantity)
            where h.trangThai = 'ACTIVE' and c.trangThai = true and h.tonKho >= :quantity
                and (:logo = false or h.choPhepCaNhanHoa = true)
                and (:event = '' or lower(c.dipLe) = lower(:event))
            """)
    List<GiftCandidate> findGiftCandidates(int quantity, String event, boolean logo, TrangThaiDon delivered);

    Optional<HopQua> findByDuongDanSlugAndTrangThai(String duongDanSlug, String trangThai);

    List<HopQua> findByTrangThaiAndDanhMuc_DipLeIgnoreCaseOrderByNgayTaoDesc(String trangThai, String dipLe);

    boolean existsByMaSkuIgnoreCase(String maSku);

    boolean existsByMaSkuIgnoreCaseAndMaHopQuaNot(String maSku, Long maHopQua);

    boolean existsByDuongDanSlugIgnoreCase(String duongDanSlug);

    boolean existsByDuongDanSlugIgnoreCaseAndMaHopQuaNot(String duongDanSlug, Long maHopQua);

    @Lock(LockModeType.PESSIMISTIC_READ)
    Optional<HopQua> findLockedByMaHopQua(Long maHopQua);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<HopQua> findForUpdateByMaHopQua(Long maHopQua);

    @Modifying(flushAutomatically = true)
    @Query("""
            UPDATE HopQua h SET h.tonKho = h.tonKho - :quantity
            WHERE h.maHopQua = :id AND h.trangThai = 'ACTIVE' AND h.tonKho >= :quantity
              AND (:customized = false OR h.choPhepCaNhanHoa = true)
            """)
    int decrementStockIfAvailable(@Param("id") Long id, @Param("quantity") int quantity,
                                  @Param("customized") boolean customized);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE HopQua h SET h.tonKho = h.tonKho + :quantity WHERE h.maHopQua = :id")
    int incrementStock(@Param("id") Long id, @Param("quantity") int quantity);
}
