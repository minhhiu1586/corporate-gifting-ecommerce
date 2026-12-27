package vn.quatangviet.backend.repository.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.NguoiDung;

import java.util.Optional;

public interface NguoiDungRepository extends JpaRepository<NguoiDung, Long> {
    Optional<NguoiDung> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
}
