package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.Check;

@Entity
@Table(name = "phan_bo_giao_hang", uniqueConstraints = @UniqueConstraint(
        name = "uk_phan_bo_diem_dong", columnNames = {"ma_diem_giao", "ma_dong_don"}),
        indexes = @Index(name = "idx_phan_bo_dong", columnList = "ma_dong_don"))
@Check(constraints = "so_luong > 0")
public class PhanBoGiaoHang {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_phan_bo")
    private Long maPhanBo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ma_diem_giao", nullable = false)
    private DiemGiaoHang diemGiao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ma_dong_don", nullable = false)
    private ChiTietDon dongDon;

    @Column(name = "so_luong", nullable = false)
    private int soLuong;

    protected PhanBoGiaoHang() {}

    public PhanBoGiaoHang(DiemGiaoHang diemGiao, ChiTietDon dongDon, int soLuong) {
        if (!diemGiao.getDonHang().getMaDonHang().equals(dongDon.getDonHang().getMaDonHang())) {
            throw new IllegalArgumentException("Dòng quà và điểm giao phải cùng đơn");
        }
        this.diemGiao = diemGiao;
        this.dongDon = dongDon;
        this.soLuong = soLuong;
    }

    public DiemGiaoHang getDiemGiao() { return diemGiao; }
    public ChiTietDon getDongDon() { return dongDon; }
    public int getSoLuong() { return soLuong; }
}
