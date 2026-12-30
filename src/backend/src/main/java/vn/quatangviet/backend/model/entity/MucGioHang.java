package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "muc_gio_hang", indexes = {
    @Index(name = "idx_gio_hang_nguoi_dung", columnList = "ma_nguoi_dung")
})
public class MucGioHang {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_muc_gio_hang")
    private Long maMucGioHang;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_nguoi_dung", nullable = false)
    private NguoiDung nguoiDung;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_hop_qua", nullable = false)
    private HopQua hopQua;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_thiet_ke")
    private ThietKeCaNhan thietKeCaNhan;

    @Column(name = "so_luong", nullable = false)
    private Integer soLuong = 1;

    @Column(name = "da_gui_nhac_bo_quen", nullable = false)
    private Boolean daGuiNhacBoQuen = false;

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"));

    @Column(name = "ngay_cap_nhat", nullable = false)
    private LocalDateTime ngayCapNhat = LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"));

    public void markCartChanged() {
        daGuiNhacBoQuen = false;
        this.ngayCapNhat = LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"));
    }

    public Long getMaMucGioHang() { return maMucGioHang; }
    public void setMaMucGioHang(Long maMucGioHang) { this.maMucGioHang = maMucGioHang; }
    public NguoiDung getNguoiDung() { return nguoiDung; }
    public void setNguoiDung(NguoiDung nguoiDung) { this.nguoiDung = nguoiDung; }
    public HopQua getHopQua() { return hopQua; }
    public void setHopQua(HopQua hopQua) { this.hopQua = hopQua; }
    public ThietKeCaNhan getThietKeCaNhan() { return thietKeCaNhan; }
    public void setThietKeCaNhan(ThietKeCaNhan thietKeCaNhan) { this.thietKeCaNhan = thietKeCaNhan; }
    public Integer getSoLuong() { return soLuong; }
    public void setSoLuong(Integer soLuong) { this.soLuong = soLuong; }
    public Boolean getDaGuiNhacBoQuen() { return daGuiNhacBoQuen; }
    public void setDaGuiNhacBoQuen(Boolean daGuiNhacBoQuen) { this.daGuiNhacBoQuen = daGuiNhacBoQuen; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
    public LocalDateTime getNgayCapNhat() { return ngayCapNhat; }
    public void setNgayCapNhat(LocalDateTime ngayCapNhat) { this.ngayCapNhat = ngayCapNhat; }
}
