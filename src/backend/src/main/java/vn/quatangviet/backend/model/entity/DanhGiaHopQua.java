package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.Check;
import org.hibernate.annotations.ColumnDefault;

import java.time.LocalDateTime;

@Entity
@Table(name = "danh_gia_hop_qua",
        uniqueConstraints = @UniqueConstraint(name = "uk_danh_gia_don_qua", columnNames = {"ma_don_hang", "ma_hop_qua"}),
        indexes = @Index(name = "idx_danh_gia_cong_khai", columnList = "ma_hop_qua, bi_an, ma_danh_gia"))
@Check(name = "chk_danh_gia_sao", constraints = "so_sao BETWEEN 1 AND 5")
public class DanhGiaHopQua {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_danh_gia")
    private Long maDanhGia;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ma_don_hang", nullable = false, updatable = false)
    private DonHang donHang;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ma_hop_qua", nullable = false, updatable = false)
    private HopQua hopQua;

    @Column(name = "so_sao", nullable = false)
    private int soSao;

    @Column(name = "nhan_xet", length = 1000)
    private String nhanXet;

    @ColumnDefault("false")
    @Column(name = "bi_an", nullable = false)
    private boolean biAn;

    @Column(name = "ly_do_kiem_duyet", length = 300)
    private String lyDoKiemDuyet;

    @Column(name = "ngay_tao", nullable = false, updatable = false)
    private LocalDateTime ngayTao;

    @Column(name = "ngay_cap_nhat", nullable = false)
    private LocalDateTime ngayCapNhat;

    @OneToMany(mappedBy = "danhGia")
    @org.hibernate.annotations.BatchSize(size = 50)
    @org.hibernate.annotations.SQLRestriction("xoa_luc is null")
    @OrderBy("maAnh ASC")
    private java.util.List<AnhDanhGia> photos = new java.util.ArrayList<>();

    public java.util.List<AnhDanhGia> getPhotos() { return photos; }

    protected DanhGiaHopQua() {}

    public DanhGiaHopQua(DonHang order, HopQua product, int stars, String comment) {
        donHang = order;
        hopQua = product;
        edit(stars, comment);
        ngayTao = ngayCapNhat;
    }

    public void edit(int stars, String comment) {
        soSao = stars;
        nhanXet = comment == null || comment.isBlank() ? null : comment.strip();
        ngayCapNhat = LocalDateTime.now();
    }

    public void moderate(boolean hidden, String reason) {
        biAn = hidden;
        lyDoKiemDuyet = reason.strip();
    }

    public Long getMaDanhGia() { return maDanhGia; }
    public DonHang getDonHang() { return donHang; }
    public HopQua getHopQua() { return hopQua; }
    public int getSoSao() { return soSao; }
    public String getNhanXet() { return nhanXet; }
    public boolean isBiAn() { return biAn; }
    public String getLyDoKiemDuyet() { return lyDoKiemDuyet; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public LocalDateTime getNgayCapNhat() { return ngayCapNhat; }
}
