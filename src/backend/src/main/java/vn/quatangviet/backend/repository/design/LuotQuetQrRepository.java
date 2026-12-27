package vn.quatangviet.backend.repository.design;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.LuotQuetQr;

import java.time.LocalDateTime;

public interface LuotQuetQrRepository extends JpaRepository<LuotQuetQr, Long> {

    long countByMaQrLoiChuc_MaQrAndIpBamAndThoiDiemQuetAfter(
            Long maQr,
            String ipBam,
            LocalDateTime since);
}
