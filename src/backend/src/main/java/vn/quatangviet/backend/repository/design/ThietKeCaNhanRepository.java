package vn.quatangviet.backend.repository.design;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;

import java.util.List;

public interface ThietKeCaNhanRepository extends JpaRepository<ThietKeCaNhan, Long> {

    List<ThietKeCaNhan> findByNguoiDung_MaNguoiDungOrderByNgayCapNhatDesc(Long maNguoiDung);

    @Query("""
            select d.maThietKe from ThietKeCaNhan d
            where d.nguoiDung.maNguoiDung = :userId and d.yeuThich = true
            order by d.maThietKe desc
            """)
    List<Long> favoriteIds(Long userId);

    boolean existsByMaThietKeAndNguoiDung_MaNguoiDung(Long designId, Long userId);

    @Modifying
    @Query("""
            update ThietKeCaNhan d set d.yeuThich = :favorite
            where d.maThietKe = :designId and d.nguoiDung.maNguoiDung = :userId
            """)
    int setFavorite(Long userId, Long designId, boolean favorite);
}
