package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "hop_qua", indexes = {
    @Index(name = "idx_hop_qua_danh_muc", columnList = "ma_danh_muc"),
    @Index(name = "idx_hop_qua_gia", columnList = "gia_co_ban")
})
public class HopQua {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_hop_qua")
    private Long maHopQua;

    @ElementCollection
    @CollectionTable(name = "hop_qua_doi_tuong",
            joinColumns = @JoinColumn(name = "ma_hop_qua", nullable = false),
            indexes = @Index(name = "idx_qua_doi_tuong", columnList = "doi_tuong, ma_hop_qua"))
    @Enumerated(EnumType.STRING)
    @Column(name = "doi_tuong", nullable = false)
    private Set<DoiTuongNhan> doiTuongNhan = new HashSet<>();

    public List<String> getDoiTuongNhan() {
        return doiTuongNhan.stream().map(Enum::name).sorted().toList();
    }

    public void replaceRecipients(Set<DoiTuongNhan> labels) {
        doiTuongNhan.clear();
        doiTuongNhan.addAll(labels);
    }

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_danh_muc", nullable = false)
    private DanhMuc danhMuc;

    @Column(name = "ma_sku", nullable = false, unique = true, length = 40)
    private String maSku;

    @Column(name = "ten_hop_qua", nullable = false, length = 150)
    private String tenHopQua;

    @Column(name = "duong_dan_slug", nullable = false, unique = true, length = 160)
    private String duongDanSlug;

    @Column(name = "mo_ta_ngan", length = 300)
    private String moTaNgan;

    @Column(name = "mo_ta_chi_tiet", columnDefinition = "TEXT")
    private String moTaChiTiet;

    @Column(name = "thanh_phan_combo", columnDefinition = "JSON")
    private String thanhPhanCombo;

    @Column(name = "gia_co_ban", nullable = false, precision = 12, scale = 2)
    private BigDecimal giaCoBan;

    @Column(name = "gia_niem_yet", precision = 12, scale = 2)
    private BigDecimal giaNiemYet;

    @Column(name = "ton_kho", nullable = false)
    private Integer tonKho = 0;

    @Column(name = "trong_luong_gram")
    private Integer trongLuongGram;

    @Column(name = "cho_phep_ca_nhan_hoa", nullable = false)
    private Boolean choPhepCaNhanHoa = true;

    @Column(name = "anh_dai_dien_url", length = 255)
    private String anhDaiDienUrl;

    @Column(name = "trang_thai", nullable = false, length = 20)
    private String trangThai = "ACTIVE";

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    public Long getMaHopQua() { return maHopQua; }
    public void setMaHopQua(Long maHopQua) { this.maHopQua = maHopQua; }
    public boolean availableForSale() {
        return "ACTIVE".equalsIgnoreCase(getTrangThai()) && getDanhMuc() != null
                && Boolean.TRUE.equals(getDanhMuc().getTrangThai())
                && getGiaCoBan() != null && getGiaCoBan().signum() > 0
                && getGiaCoBan().stripTrailingZeros().scale() <= 0;
    }

    public DanhMuc getDanhMuc() { return danhMuc; }
    public void setDanhMuc(DanhMuc danhMuc) { this.danhMuc = danhMuc; }
    public String getMaSku() { return maSku; }
    public void setMaSku(String maSku) { this.maSku = maSku; }
    public String getTenHopQua() { return tenHopQua; }
    public void setTenHopQua(String tenHopQua) { this.tenHopQua = tenHopQua; }
    public String getDuongDanSlug() { return duongDanSlug; }
    public void setDuongDanSlug(String duongDanSlug) { this.duongDanSlug = duongDanSlug; }
    public String getMoTaNgan() { return moTaNgan; }
    public void setMoTaNgan(String moTaNgan) { this.moTaNgan = moTaNgan; }
    public String getMoTaChiTiet() { return moTaChiTiet; }
    public void setMoTaChiTiet(String moTaChiTiet) { this.moTaChiTiet = moTaChiTiet; }
    public String getThanhPhanCombo() { return thanhPhanCombo; }
    public void setThanhPhanCombo(String thanhPhanCombo) { this.thanhPhanCombo = thanhPhanCombo; }
    public BigDecimal getGiaCoBan() { return giaCoBan; }
    public void setGiaCoBan(BigDecimal giaCoBan) { this.giaCoBan = giaCoBan; }
    public BigDecimal getGiaNiemYet() { return giaNiemYet; }
    public void setGiaNiemYet(BigDecimal giaNiemYet) { this.giaNiemYet = giaNiemYet; }
    public Integer getTonKho() { return tonKho; }
    public void setTonKho(Integer tonKho) { this.tonKho = tonKho; }
    public Integer getTrongLuongGram() { return trongLuongGram; }
    public void setTrongLuongGram(Integer trongLuongGram) { this.trongLuongGram = trongLuongGram; }
    public Boolean getChoPhepCaNhanHoa() { return choPhepCaNhanHoa; }
    public void setChoPhepCaNhanHoa(Boolean choPhepCaNhanHoa) { this.choPhepCaNhanHoa = choPhepCaNhanHoa; }
    public String getAnhDaiDienUrl() { return anhDaiDienUrl; }
    public void setAnhDaiDienUrl(String anhDaiDienUrl) { this.anhDaiDienUrl = anhDaiDienUrl; }
    public String getTrangThai() { return trangThai; }
    public void setTrangThai(String trangThai) { this.trangThai = trangThai; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
}
