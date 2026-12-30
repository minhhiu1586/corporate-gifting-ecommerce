package vn.quatangviet.backend.repository.design;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.MauThiep;

import java.util.List;

public interface MauThiepRepository extends JpaRepository<MauThiep, Long> {

    List<MauThiep> findByTrangThaiTrueOrderByMaMauThiepAsc();

    List<MauThiep> findByTrangThaiTrueAndDipLeIgnoreCaseOrderByMaMauThiepAsc(String dipLe);

    List<MauThiep> findByTrangThaiTrueAndGoiPremiumOrderByMaMauThiepAsc(Boolean goiPremium);

    List<MauThiep> findByTrangThaiTrueAndDipLeIgnoreCaseAndGoiPremiumOrderByMaMauThiepAsc(
            String dipLe,
            Boolean goiPremium);
}
