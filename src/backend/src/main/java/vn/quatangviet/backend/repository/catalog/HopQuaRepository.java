package vn.quatangviet.backend.repository.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.quatangviet.backend.model.entity.HopQua;

import java.util.List;
import java.util.Optional;

public interface HopQuaRepository extends JpaRepository<HopQua, Long>, JpaSpecificationExecutor<HopQua> {

    Optional<HopQua> findByDuongDanSlugAndTrangThai(String duongDanSlug, String trangThai);

    List<HopQua> findByTrangThaiAndDanhMuc_DipLeIgnoreCaseOrderByNgayTaoDesc(String trangThai, String dipLe);

    boolean existsByMaSkuIgnoreCase(String maSku);

    boolean existsByMaSkuIgnoreCaseAndMaHopQuaNot(String maSku, Long maHopQua);

    boolean existsByDuongDanSlugIgnoreCase(String duongDanSlug);

    boolean existsByDuongDanSlugIgnoreCaseAndMaHopQuaNot(String duongDanSlug, Long maHopQua);

    @Modifying
    @Query("UPDATE HopQua h SET h.tonKho = h.tonKho - :quantity WHERE h.maHopQua = :id AND h.tonKho >= :quantity")
    int decrementStockIfAvailable(@Param("id") Long id, @Param("quantity") int quantity);

    @Modifying
    @Query("UPDATE HopQua h SET h.tonKho = h.tonKho + :quantity WHERE h.maHopQua = :id")
    int incrementStock(@Param("id") Long id, @Param("quantity") int quantity);
}
