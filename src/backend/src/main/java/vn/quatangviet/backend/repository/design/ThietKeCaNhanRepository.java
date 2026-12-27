package vn.quatangviet.backend.repository.design;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;

import java.util.List;

public interface ThietKeCaNhanRepository extends JpaRepository<ThietKeCaNhan, Long> {

    List<ThietKeCaNhan> findByNguoiDung_MaNguoiDungOrderByNgayCapNhatDesc(Long maNguoiDung);
}
