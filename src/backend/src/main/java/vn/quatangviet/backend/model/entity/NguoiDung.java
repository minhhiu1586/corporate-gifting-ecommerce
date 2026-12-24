package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "nguoi_dung", indexes = {
    @Index(name = "idx_nguoi_dung_vai_tro", columnList = "vai_tro")
})
public class NguoiDung {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_nguoi_dung")
    private Long maNguoiDung;

    @Column(name = "email", nullable = false, unique = true, length = 100)
    private String email;

    @Column(name = "mat_khau_bam", nullable = false, length = 255)
    private String matKhauBam;

    @Column(name = "ho_ten", nullable = false, length = 100)
    private String hoTen;

    @Column(name = "so_dien_thoai", length = 15)
    private String soDienThoai;

    @Column(name = "anh_dai_dien_url", length = 255)
    private String anhDaiDienUrl;

    @Column(name = "vai_tro", nullable = false, length = 20)
    private String vaiTro = "KHACH_HANG";

    @Column(name = "ten_cong_ty", length = 150)
    private String tenCongTy;

    @Column(name = "ma_so_thue", length = 20)
    private String maSoThue;

    @Column(name = "dia_chi_xuat_vat", length = 255)
    private String diaChiXuatVat;

    @Column(name = "so_lan_sai_mk", nullable = false)
    private Integer soLanSaiMk = 0;

    @Column(name = "khoa_den_luc")
    private LocalDateTime khoaDenLuc;

    @Column(name = "trang_thai", nullable = false, length = 20)
    private String trangThai = "ACTIVE";

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    @Column(name = "ngay_cap_nhat", nullable = false)
    private LocalDateTime ngayCapNhat = LocalDateTime.now();

    @PreUpdate
    public void preUpdate() {
        this.ngayCapNhat = LocalDateTime.now();
    }

    public boolean kiemTraDangKhoa() {
        return khoaDenLuc != null && khoaDenLuc.isAfter(LocalDateTime.now());
    }

    public Long getMaNguoiDung() { return maNguoiDung; }
    public void setMaNguoiDung(Long maNguoiDung) { this.maNguoiDung = maNguoiDung; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getMatKhauBam() { return matKhauBam; }
    public void setMatKhauBam(String matKhauBam) { this.matKhauBam = matKhauBam; }
    public String getHoTen() { return hoTen; }
    public void setHoTen(String hoTen) { this.hoTen = hoTen; }
    public String getSoDienThoai() { return soDienThoai; }
    public void setSoDienThoai(String soDienThoai) { this.soDienThoai = soDienThoai; }
    public String getAnhDaiDienUrl() { return anhDaiDienUrl; }
    public void setAnhDaiDienUrl(String anhDaiDienUrl) { this.anhDaiDienUrl = anhDaiDienUrl; }
    public String getVaiTro() { return vaiTro; }
    public void setVaiTro(String vaiTro) { this.vaiTro = vaiTro; }
    public String getTenCongTy() { return tenCongTy; }
    public void setTenCongTy(String tenCongTy) { this.tenCongTy = tenCongTy; }
    public String getMaSoThue() { return maSoThue; }
    public void setMaSoThue(String maSoThue) { this.maSoThue = maSoThue; }
    public String getDiaChiXuatVat() { return diaChiXuatVat; }
    public void setDiaChiXuatVat(String diaChiXuatVat) { this.diaChiXuatVat = diaChiXuatVat; }
    public Integer getSoLanSaiMk() { return soLanSaiMk; }
    public void setSoLanSaiMk(Integer soLanSaiMk) { this.soLanSaiMk = soLanSaiMk; }
    public LocalDateTime getKhoaDenLuc() { return khoaDenLuc; }
    public void setKhoaDenLuc(LocalDateTime khoaDenLuc) { this.khoaDenLuc = khoaDenLuc; }
    public String getTrangThai() { return trangThai; }
    public void setTrangThai(String trangThai) { this.trangThai = trangThai; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
    public LocalDateTime getNgayCapNhat() { return ngayCapNhat; }
    public void setNgayCapNhat(LocalDateTime ngayCapNhat) { this.ngayCapNhat = ngayCapNhat; }
}
