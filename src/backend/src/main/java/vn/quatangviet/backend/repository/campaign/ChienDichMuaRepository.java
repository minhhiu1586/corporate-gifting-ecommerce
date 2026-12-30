package vn.quatangviet.backend.repository.campaign;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import vn.quatangviet.backend.model.entity.ChienDichMua;

import java.util.Optional;

public interface ChienDichMuaRepository extends JpaRepository<ChienDichMua, Long> {

    Optional<ChienDichMua> findFirstByDangKichHoatTrueOrderByMaChienDichDesc();

    Optional<ChienDichMua> findByDuongDanSlugIgnoreCase(String duongDanSlug);

    boolean existsByDuongDanSlugIgnoreCase(String duongDanSlug);

    @Modifying
    @Query("update ChienDichMua c set c.dangKichHoat = false where c.dangKichHoat = true")
    void deactivateAllActive();
}
