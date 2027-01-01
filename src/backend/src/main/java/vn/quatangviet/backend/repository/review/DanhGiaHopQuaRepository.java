package vn.quatangviet.backend.repository.review;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import vn.quatangviet.backend.model.dto.review.ReviewSummary;
import vn.quatangviet.backend.model.entity.DanhGiaHopQua;

import java.util.List;
import java.util.Optional;

public interface DanhGiaHopQuaRepository extends JpaRepository<DanhGiaHopQua, Long> {

    String PUBLIC_REVIEWS = " from DanhGiaHopQua r where r.biAn = false and r.hopQua.trangThai = 'ACTIVE' ";

    @Query("select r.soSao as stars, count(r) as total" + PUBLIC_REVIEWS + "group by r.soSao")
    List<vn.quatangviet.backend.model.dto.review.StarCount> countByStars();

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"hopQua", "donHang.nguoiDung"})
    @Query("select r" + PUBLIC_REVIEWS + "and (:stars is null or r.soSao = :stars)")
    List<DanhGiaHopQua> publicReviews(Integer stars, Pageable page);

    boolean existsByDonHang_MaDonHangAndHopQua_MaHopQua(Long orderId, Long productId);

    List<DanhGiaHopQua> findByDonHang_MaDonHangOrderByMaDanhGiaAsc(Long orderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<DanhGiaHopQua> findLockedByDonHang_MaDonHangAndHopQua_MaHopQua(Long orderId, Long productId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<DanhGiaHopQua> findLockedByMaDanhGia(Long id);

    List<DanhGiaHopQua> findByHopQua_MaHopQuaAndBiAnFalse(Long productId, Pageable page);

    Page<DanhGiaHopQua> findByBiAn(boolean hidden, Pageable page);

    @Query("""
            select count(r) as total, avg(r.soSao) as averageStars,
                   coalesce(sum(case when r.soSao <= 2 then 1 else 0 end), 0) as lowRatings
            from DanhGiaHopQua r where r.hopQua.maHopQua = :productId and r.biAn = false
            """)
    ReviewSummary summarize(Long productId);
}
