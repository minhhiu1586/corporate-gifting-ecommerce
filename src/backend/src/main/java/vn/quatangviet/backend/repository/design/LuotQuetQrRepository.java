package vn.quatangviet.backend.repository.design;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.quatangviet.backend.model.entity.LuotQuetQr;

import java.time.LocalDateTime;

public interface LuotQuetQrRepository extends JpaRepository<LuotQuetQr, Long> {

    @Query("""
            select count(s) from LuotQuetQr s
            where s.maQrLoiChuc.maQr = :qrId and s.ipBam = :ipHash
              and s.thoiDiemQuet > :since
            """)
    long countRecent(@Param("qrId") Long qrId, @Param("ipHash") String ipHash,
                     @Param("since") LocalDateTime since);

    long countByMaQrLoiChuc_MaQrAndNghiNgoSpamFalse(Long maQr);
}
