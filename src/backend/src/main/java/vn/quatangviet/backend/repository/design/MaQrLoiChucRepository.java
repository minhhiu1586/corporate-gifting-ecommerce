package vn.quatangviet.backend.repository.design;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MaQrLoiChucRepository extends JpaRepository<MaQrLoiChuc, Long> {

    @EntityGraph(attributePaths = "donHang")
    Optional<MaQrLoiChuc> findByMaDuyNhatIgnoreCase(String maDuyNhat);

    boolean existsByMaDuyNhatIgnoreCase(String maDuyNhat);

    List<MaQrLoiChuc> findByThietKeCaNhan_MaThietKeIn(Collection<Long> maThietKeList);

    List<MaQrLoiChuc> findByDonHang_MaDonHang(Long maDonHang);
}
