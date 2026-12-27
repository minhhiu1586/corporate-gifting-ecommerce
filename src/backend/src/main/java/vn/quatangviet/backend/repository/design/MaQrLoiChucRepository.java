package vn.quatangviet.backend.repository.design;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;

import java.util.Optional;

public interface MaQrLoiChucRepository extends JpaRepository<MaQrLoiChuc, Long> {

    Optional<MaQrLoiChuc> findByMaDuyNhatIgnoreCase(String maDuyNhat);

    boolean existsByMaDuyNhatIgnoreCase(String maDuyNhat);
}
