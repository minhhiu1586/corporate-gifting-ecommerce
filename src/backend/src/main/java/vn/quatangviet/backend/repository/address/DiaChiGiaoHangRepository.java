package vn.quatangviet.backend.repository.address;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.DiaChiGiaoHang;
import vn.quatangviet.backend.model.entity.NguoiDung;

import java.util.List;
import java.util.Optional;

public interface DiaChiGiaoHangRepository extends JpaRepository<DiaChiGiaoHang, Long> {

    List<DiaChiGiaoHang> findByNguoiDung_MaNguoiDungOrderByMacDinhDescMaDiaChiDesc(Long userId);

    long countByNguoiDung(NguoiDung owner);

    Optional<DiaChiGiaoHang> findByMaDiaChiAndNguoiDung(Long id, NguoiDung owner);

    Optional<DiaChiGiaoHang> findByNguoiDungAndMacDinhTrue(NguoiDung owner);

    Optional<DiaChiGiaoHang> findFirstByNguoiDungOrderByMaDiaChiDesc(NguoiDung owner);
}
