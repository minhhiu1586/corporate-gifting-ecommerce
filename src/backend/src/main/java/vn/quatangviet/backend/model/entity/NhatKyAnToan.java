package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "nhat_ky_an_toan", indexes = {
    @Index(name = "idx_an_toan_thoi_diem", columnList = "thoi_diem"),
    @Index(name = "idx_an_toan_loai", columnList = "loai_canh_bao")
})
public class NhatKyAnToan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_canh_bao")
    private Long maCanhBao;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_nguoi_dung")
    private NguoiDung nguoiDung;

    @Column(name = "loai_canh_bao", nullable = false, length = 40)
    private String loaiCanhBao;

    @Column(name = "muc_do", nullable = false, length = 15)
    private String mucDo = "MEDIUM";

    @Column(name = "endpoint", length = 150)
    private String endpoint;

    @Column(name = "ip_bam", length = 64)
    private String ipBam;

    @Column(name = "chi_tiet", columnDefinition = "TEXT")
    private String chiTiet;

    @Column(name = "da_xu_ly", nullable = false)
    private Boolean daXuLy = false;

    @Column(name = "thoi_diem", nullable = false)
    private LocalDateTime thoiDiem = LocalDateTime.now();

    public Long getMaCanhBao() { return maCanhBao; }
    public void setMaCanhBao(Long maCanhBao) { this.maCanhBao = maCanhBao; }
    public NguoiDung getNguoiDung() { return nguoiDung; }
    public void setNguoiDung(NguoiDung nguoiDung) { this.nguoiDung = nguoiDung; }
    public String getLoaiCanhBao() { return loaiCanhBao; }
    public void setLoaiCanhBao(String loaiCanhBao) { this.loaiCanhBao = loaiCanhBao; }
    public String getMucDo() { return mucDo; }
    public void setMucDo(String mucDo) { this.mucDo = mucDo; }
    public String getEndpoint() { return endpoint; }
    public void setEndpoint(String endpoint) { this.endpoint = endpoint; }
    public String getIpBam() { return ipBam; }
    public void setIpBam(String ipBam) { this.ipBam = ipBam; }
    public String getChiTiet() { return chiTiet; }
    public void setChiTiet(String chiTiet) { this.chiTiet = chiTiet; }
    public Boolean getDaXuLy() { return daXuLy; }
    public void setDaXuLy(Boolean daXuLy) { this.daXuLy = daXuLy; }
    public LocalDateTime getThoiDiem() { return thoiDiem; }
    public void setThoiDiem(LocalDateTime thoiDiem) { this.thoiDiem = thoiDiem; }
}
