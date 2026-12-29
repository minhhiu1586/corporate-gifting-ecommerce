package vn.quatangviet.backend.repository.design;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MaQrLoiChucRepository extends JpaRepository<MaQrLoiChuc, Long> {

    @EntityGraph(attributePaths = "donHang")
    Optional<MaQrLoiChuc> findByMaDuyNhatIgnoreCase(String maDuyNhat);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<MaQrLoiChuc> findLockedByMaDuyNhatIgnoreCase(String maDuyNhat);

    boolean existsByMaDuyNhatIgnoreCase(String maDuyNhat);

    @Query("""
            select qr from MaQrLoiChuc qr
            where qr.maQr in (
                select min(q.maQr) from MaQrLoiChuc q
                where q.thietKeCaNhan.maThietKe in :designIds
                group by q.thietKeCaNhan.maThietKe
            )
            """)
    List<MaQrLoiChuc> findOriginalsByDesignIds(Collection<Long> designIds);

    List<MaQrLoiChuc> findByDonHang_MaDonHang(Long maDonHang);
}
