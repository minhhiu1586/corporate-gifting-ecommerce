package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "su_kien_da_luu", indexes = {
    @Index(name = "idx_su_kien_nguoi_dung", columnList = "ma_nguoi_dung")
})
public class SuKienDaLuu {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_su_kien")
    private Long maSuKien;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_nguoi_dung", nullable = false)
    private NguoiDung nguoiDung;

    @Column(name = "ten_su_kien", nullable = false, length = 150)
    private String tenSuKien;

    @Column(name = "loai_su_kien", length = 50)
    private String loaiSuKien;

    @Column(name = "ngay_dien_ra", nullable = false)
    private LocalDate ngayDienRa;

    @Column(name = "nhac_truoc_so_ngay", nullable = false)
    private Integer nhacTruocSoNgay = 14;

    @Column(name = "ghi_chu", length = 300)
    private String ghiChu;

    @Column(name = "nam_nhac_gan_nhat")
    private Integer namNhacGanNhat;

    @Column(name = "trang_thai", nullable = false)
    private Boolean trangThai = true;

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    public Long getMaSuKien() { return maSuKien; }
    public void setMaSuKien(Long maSuKien) { this.maSuKien = maSuKien; }
    public NguoiDung getNguoiDung() { return nguoiDung; }
    public void setNguoiDung(NguoiDung nguoiDung) { this.nguoiDung = nguoiDung; }
    public String getTenSuKien() { return tenSuKien; }
    public void setTenSuKien(String tenSuKien) { this.tenSuKien = tenSuKien; }
    public String getLoaiSuKien() { return loaiSuKien; }
    public void setLoaiSuKien(String loaiSuKien) { this.loaiSuKien = loaiSuKien; }
    public LocalDate getNgayDienRa() { return ngayDienRa; }
    public void setNgayDienRa(LocalDate ngayDienRa) { this.ngayDienRa = ngayDienRa; }
    public Integer getNhacTruocSoNgay() { return nhacTruocSoNgay; }
    public void setNhacTruocSoNgay(Integer nhacTruocSoNgay) { this.nhacTruocSoNgay = nhacTruocSoNgay; }
    public String getGhiChu() { return ghiChu; }
    public void setGhiChu(String ghiChu) { this.ghiChu = ghiChu; }
    public Integer getNamNhacGanNhat() { return namNhacGanNhat; }
    public void setNamNhacGanNhat(Integer namNhacGanNhat) { this.namNhacGanNhat = namNhacGanNhat; }
    public Boolean getTrangThai() { return trangThai; }
    public void setTrangThai(Boolean trangThai) { this.trangThai = trangThai; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
}
