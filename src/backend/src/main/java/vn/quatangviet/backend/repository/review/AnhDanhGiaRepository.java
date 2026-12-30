package vn.quatangviet.backend.repository.review;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.AnhDanhGia;
import java.time.LocalDateTime;
import java.util.List;

public interface AnhDanhGiaRepository extends JpaRepository<AnhDanhGia, Long> {
    java.util.Optional<AnhDanhGia> findByMaAnhAndDanhGia(Long id, vn.quatangviet.backend.model.entity.DanhGiaHopQua review);
    List<AnhDanhGia> findTop50ByXoaLucLessThanEqualOrderByXoaLucAsc(LocalDateTime now);
}
