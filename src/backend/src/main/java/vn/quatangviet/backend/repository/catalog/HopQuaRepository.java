package vn.quatangviet.backend.repository.catalog;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.DoiTuongNhan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.model.dto.catalog.GiftCandidate;

import java.util.List;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.Optional;

public interface HopQuaRepository extends JpaRepository<HopQua, Long>, JpaSpecificationExecutor<HopQua> {

    String AVAILABLE = """
            select h from HopQua h join fetch h.danhMuc c
            where h.trangThai = 'ACTIVE' and c.trangThai = true and h.giaCoBan >= 1
              and h.giaCoBan = floor(h.giaCoBan) and h.tonKho > 0
            """;
    String BY_SALES = """
            order by (select coalesce(sum(l.soLuong), 0L) from ChiTietDon l
                      where l.hopQua = h and l.donHang.trangThai = :delivered) desc,
                     h.ngayTao desc, h.maHopQua desc
            """;

    @Query(AVAILABLE + """
            and h.maHopQua <> :source and c.maDanhMuc = :category
            order by abs(h.giaCoBan - :price), h.maHopQua
            """)
    List<HopQua> similarGifts(Long source, Long category, BigDecimal price, Pageable page);

    @Query(AVAILABLE + """
            and (:soldOnly = false or exists (select 1 from ChiTietDon l
                where l.hopQua = h and l.donHang.trangThai = :delivered))
            """ + BY_SALES)
    List<HopQua> rankedGifts(TrangThaiDon delivered, boolean soldOnly, Pageable page);

    @Query(AVAILABLE + """
            and c.maDanhMuc in :categories
            """ + BY_SALES)
    List<HopQua> preferredGifts(Set<Long> categories, TrangThaiDon delivered, Pageable page);

    @Query("""
            select l.hopQua.danhMuc.maDanhMuc from ChiTietDon l
            where l.donHang.nguoiDung.maNguoiDung = :userId and l.donHang.trangThai = :delivered
            group by l.hopQua.danhMuc.maDanhMuc
            order by max(l.donHang.ngayTao) desc, l.hopQua.danhMuc.maDanhMuc
            """)
    List<Long> purchasedCategories(Long userId, TrangThaiDon delivered, Pageable page);

    @Query("""
            select e.maDoiTuong from NhatKyHanhVi e join HopQua h on h.maHopQua = e.maDoiTuong
            where e.nguoiDung.maNguoiDung = :userId and e.loaiSuKien = 'product_view'
              and e.thoiDiem between :since and :now
              and h.trangThai = 'ACTIVE' and h.danhMuc.trangThai = true and h.tonKho > 0
            group by e.maDoiTuong order by max(e.thoiDiem) desc, e.maDoiTuong desc
            """)
    List<Long> recentProductIds(Long userId, LocalDateTime since, LocalDateTime now, Pageable page);

    @Query(AVAILABLE + " and h.maHopQua in :ids")
    List<HopQua> availableByIds(List<Long> ids);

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
            where h.trangThai = 'ACTIVE' and c.trangThai = true and h.giaCoBan >= 1
              and h.giaCoBan = floor(h.giaCoBan) and h.tonKho >= :quantity
                and (:logo = false or h.choPhepCaNhanHoa = true)
                and (:recipient is null or :recipient member of h.doiTuongNhan)
                and (:event = '' or lower(c.dipLe) = lower(:event))
            """)
    List<GiftCandidate> findGiftCandidates(int quantity, String event, boolean logo,
                                            DoiTuongNhan recipient, TrangThaiDon delivered);

    @Query("""
            select h from HopQua h join fetch h.danhMuc c
            where h.duongDanSlug = :duongDanSlug and h.trangThai = :trangThai and c.trangThai = true
              and h.giaCoBan >= 1 and h.giaCoBan = floor(h.giaCoBan)
            """)
    Optional<HopQua> findByDuongDanSlugAndTrangThai(String duongDanSlug, String trangThai);

    @Query("""
            select h from HopQua h join fetch h.danhMuc c
            where h.trangThai = :trangThai and c.trangThai = true and lower(c.dipLe) = lower(:dipLe)
              and h.giaCoBan >= 1 and h.giaCoBan = floor(h.giaCoBan)
            order by h.ngayTao desc
            """)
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
              AND h.danhMuc IN (SELECT c FROM DanhMuc c WHERE c.trangThai = true)
              AND h.giaCoBan >= 1 AND h.giaCoBan = floor(h.giaCoBan)
              AND (:customized = false OR h.choPhepCaNhanHoa = true)
            """)
    int decrementStockIfAvailable(@Param("id") Long id, @Param("quantity") int quantity,
                                  @Param("customized") boolean customized);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE HopQua h SET h.tonKho = h.tonKho + :quantity WHERE h.maHopQua = :id")
    int incrementStock(@Param("id") Long id, @Param("quantity") int quantity);
}
