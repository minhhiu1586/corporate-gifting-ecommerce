package vn.quatangviet.backend.repository.campaign;

import org.springframework.data.jpa.repository.JpaRepository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import vn.quatangviet.backend.model.entity.ChienDichMua;

import java.util.List;
import java.util.Optional;

public interface ChienDichMuaRepository extends JpaRepository<ChienDichMua, Long> {

    Optional<ChienDichMua> findFirstByDangKichHoatTrueOrderByMaChienDichDesc();

    Optional<ChienDichMua> findByDuongDanSlugIgnoreCase(String duongDanSlug);

    boolean existsByDuongDanSlugIgnoreCase(String duongDanSlug);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from ChienDichMua c order by c.maChienDich")
    List<ChienDichMua> findAllForActivation();
}
