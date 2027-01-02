package vn.quatangviet.backend.repository.dashboard;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.quatangviet.backend.model.dto.analytics.VerifiedPurchase;
import vn.quatangviet.backend.model.dto.dashboard.DashboardData;
import vn.quatangviet.backend.model.dto.dashboard.DashboardFilter;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;

/** Parameterized, date-scoped projections. EXISTS filters never multiply order values. */
@Repository
public class DashboardRepository {
    private final NamedParameterJdbcTemplate jdbc;
    @org.springframework.beans.factory.annotation.Value("#{environment.acceptsProfiles('demo') && !environment.acceptsProfiles('prod')}")
    private boolean demoReports;
    public DashboardRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record OrderRow(long id, String code, LocalDateTime created, String status, String source,
                           BigDecimal amount, BigDecimal merchandise, BigDecimal shipping,
                           BigDecimal designFees, boolean paid) { }
    public record LineRow(long orderId, long categoryId, String category, String occasion,
                          String product, long quantity, BigDecimal amount, BigDecimal designFees,
                          long productId, String currentProductName, boolean premium) { }
    public record ShipmentRow(long orderId, String province, long boxes, double longitude, double latitude) { }
    public record QrRow(long orderId, long qrId, boolean active, LocalDateTime activatedAt) { }
    public record ScanRow(long qrId, boolean spam, LocalDateTime time) { }
    public record PremiumRow(long userId, BigDecimal amount, LocalDateTime paidAt,
                             LocalDateTime starts, LocalDateTime expires) { }
    public record CancelRow(boolean automatic, LocalDateTime cancelledAt) { }
    public record PaymentRow(String status) { }

    private static final String DEMO_PAYMENT = """
        :demoReports=TRUE AND t.cong_thanh_toan='DEMO'
        AND t.ma_giao_dich LIKE 'SIM-M13-2026-%' AND d.so_don_hang LIKE 'QTV-M13-2026-%'
        """;
    private static final String MATCHING_PAYMENT = """
            t.trang_thai='PAID'
            AND t.don_vi_tien_te='VND'
            AND t.so_tien=d.tong_thanh_toan AND t.thoi_diem_thanh_toan IS NOT NULL
            AND t.thoi_diem_thanh_toan >= d.ngay_tao
            AND t.thoi_diem_thanh_toan < :end
        """;
    private static final String ELIGIBLE_ORDER = """
        d.trang_thai IN ('PAID','PREPARING','SHIPPING','DELIVERED')
        AND NOT EXISTS (SELECT 1 FROM thanh_toan r WHERE r.ma_don_hang=d.ma_don_hang AND r.trang_thai='REFUND_PENDING')
        """;
    private static final String VALID_PAYMENT = ELIGIBLE_ORDER
        + " AND EXISTS (SELECT 1 FROM thanh_toan t WHERE t.ma_don_hang=d.ma_don_hang AND "
        + MATCHING_PAYMENT + " AND (t.chu_ky_hmac_hop_le=TRUE OR (" + DEMO_PAYMENT + ")))";

    public List<VerifiedPurchase> demoPurchases(DashboardFilter filter) {
        if (!demoReports) return List.of();
        String sql = """
            SELECT d.ma_don_hang, d.ma_nguoi_dung, d.tong_thanh_toan, MIN(t.thoi_diem_thanh_toan)
            FROM don_hang d JOIN thanh_toan t ON t.ma_don_hang=d.ma_don_hang
            WHERE EXISTS (SELECT 1 FROM nhat_ky_hanh_vi e WHERE e.loai_su_kien='purchase'
                AND e.ma_doi_tuong=d.ma_don_hang AND e.thoi_diem>=:start AND e.thoi_diem<:end)
            AND (%s) AND (%s) AND (%s)
            GROUP BY d.ma_don_hang, d.ma_nguoi_dung, d.tong_thanh_toan
            """.formatted(ELIGIBLE_ORDER, MATCHING_PAYMENT, DEMO_PAYMENT);
        return jdbc.query(sql, params(filter), (r, n) ->
            new VerifiedPurchase(r.getLong(1), r.getLong(2), r.getBigDecimal(3), time(r, 4)));
    }

    private String scope(DashboardFilter f, String dateField) {
        return " d."+dateField+" >= :start AND d."+dateField+" < :end"
            + (f.utmSource() == null ? "" : " AND LOWER(COALESCE(NULLIF(TRIM(d.nguon_utm),''),'direct'))=:source")
            + (f.tinhThanh() == null ? "" : " AND EXISTS (SELECT 1 FROM diem_giao_hang s WHERE s.ma_don_hang=d.ma_don_hang AND s.tinh_thanh=:province)")
            + (f.dipLe() == null && f.nhomCombo() == null ? "" : " AND EXISTS (SELECT 1 FROM chi_tiet_don c JOIN hop_qua h ON h.ma_hop_qua=c.ma_hop_qua JOIN danh_muc m ON m.ma_danh_muc=h.ma_danh_muc WHERE c.ma_don_hang=d.ma_don_hang"+lineScope(f)+")");
    }

    private String lineScope(DashboardFilter f) {
        return (f.dipLe() == null ? "" : " AND m.dip_le=:occasion")
            + (f.nhomCombo() == null ? "" : " AND m.ma_danh_muc=:category");
    }

    private MapSqlParameterSource params(DashboardFilter f) {
        return new MapSqlParameterSource().addValue("demoReports", demoReports).addValue("start", f.start()).addValue("end", f.end())
            .addValue("source", f.utmSource()).addValue("province", f.tinhThanh())
            .addValue("occasion", f.dipLe()).addValue("category", f.nhomCombo());
    }

    public List<OrderRow> orders(DashboardFilter f) {
        return jdbc.query("""
            SELECT d.ma_don_hang,d.so_don_hang,d.ngay_tao,d.trang_thai,
            COALESCE(NULLIF(TRIM(d.nguon_utm),''),'direct') AS source,d.tong_thanh_toan,
            d.tam_tinh-d.giam_theo_so_luong-d.giam_voucher AS merchandise,d.tong_phi_ship,d.tong_phu_phi_premium,
            CASE WHEN ("""+VALID_PAYMENT+") THEN TRUE ELSE FALSE END AS paid FROM don_hang d WHERE "
            +scope(f,"ngay_tao")+" ORDER BY d.ngay_tao DESC,d.ma_don_hang DESC",params(f),(r,n)->new OrderRow(
                r.getLong(1),r.getString(2),time(r,3),r.getString(4),r.getString(5).toLowerCase(java.util.Locale.ROOT),
                r.getBigDecimal(6),r.getBigDecimal(7),r.getBigDecimal(8),r.getBigDecimal(9),r.getBoolean(10)));
    }

    public List<LineRow> lines(DashboardFilter f) {
        return jdbc.query("""
            SELECT c.ma_don_hang,m.ma_danh_muc,m.ten_danh_muc,m.dip_le,c.ten_hop_qua_luc_dat,
            c.so_luong,c.thanh_tien,c.phu_phi_premium,h.ma_hop_qua,h.ten_hop_qua,
            CASE WHEN c.phu_phi_premium>0 OR tk.dung_goi_premium=TRUE OR tk.phu_phi_premium>0
                OR NULLIF(TRIM(tk.url_logo),'') IS NOT NULL OR NULLIF(TRIM(tk.url_chu_ky),'') IS NOT NULL
                THEN TRUE ELSE FALSE END AS premium FROM chi_tiet_don c
            JOIN don_hang d ON d.ma_don_hang=c.ma_don_hang JOIN hop_qua h ON h.ma_hop_qua=c.ma_hop_qua
            LEFT JOIN thiet_ke_ca_nhan tk ON tk.ma_thiet_ke=c.ma_thiet_ke
            JOIN danh_muc m ON m.ma_danh_muc=h.ma_danh_muc WHERE """+scope(f,"ngay_tao")+lineScope(f)
            +" ORDER BY c.ma_dong_don",params(f),(r,n)->new LineRow(r.getLong(1),r.getLong(2),r.getString(3),
                r.getString(4),r.getString(5),r.getLong(6),r.getBigDecimal(7),r.getBigDecimal(8),
                r.getLong(9),r.getString(10),r.getBoolean(11)));
    }

    public List<ShipmentRow> shipments(DashboardFilter f) {
        return jdbc.query("""
            SELECT s.ma_don_hang,s.tinh_thanh,s.so_hop_giao,s.kinh_do,s.vi_do
            FROM diem_giao_hang s JOIN don_hang d ON d.ma_don_hang=s.ma_don_hang WHERE """
            +scope(f,"ngay_tao")+(f.tinhThanh()==null?"":" AND s.tinh_thanh=:province"),params(f),
            (r,n)->new ShipmentRow(r.getLong(1),r.getString(2),r.getLong(3),r.getDouble(4),r.getDouble(5)));
    }

    public List<QrRow> qrCodes(DashboardFilter f) {
        return jdbc.query("""
            SELECT q.ma_don_hang,q.ma_qr,q.da_kich_hoat,q.ngay_kich_hoat FROM ma_qr_loi_chuc q
            JOIN don_hang d ON d.ma_don_hang=q.ma_don_hang WHERE """+scope(f,"ngay_tao"),params(f),
            (r,n)->new QrRow(r.getLong(1),r.getLong(2),r.getBoolean(3),time(r,4)));
    }

    public List<ScanRow> scans(DashboardFilter f) {
        return jdbc.query("""
            SELECT s.ma_qr,s.nghi_ngo_spam,s.thoi_diem_quet FROM luot_quet_qr s
            JOIN ma_qr_loi_chuc q ON q.ma_qr=s.ma_qr JOIN don_hang d ON d.ma_don_hang=q.ma_don_hang
            WHERE s.thoi_diem_quet>=:start AND s.thoi_diem_quet<:end AND """+scope(f,"ngay_tao"),params(f),
            (r,n)->new ScanRow(r.getLong(1),r.getBoolean(2),time(r,3)));
    }

    public List<PremiumRow> premium(DashboardFilter f) {
        // Include earlier payments to distinguish renewals and active memberships at the cutoff.
        return jdbc.query("""
            SELECT ma_nguoi_dung,so_tien,thanh_toan_luc,bat_dau_luc,het_han_luc FROM giao_dich_premium
            WHERE thanh_toan_luc IS NOT NULL AND thanh_toan_luc<:end ORDER BY thanh_toan_luc,ma_dang_ky
            """,params(f),(r,n)->new PremiumRow(r.getLong(1),r.getBigDecimal(2),time(r,3),time(r,4),time(r,5)));
    }

    public List<CancelRow> cancellations(DashboardFilter f) {
        return jdbc.query("SELECT d.huy_tu_dong,d.thoi_diem_huy FROM don_hang d WHERE d.trang_thai='CANCELLED' AND "
            +scope(f,"thoi_diem_huy"),params(f),(r,n)->new CancelRow(r.getBoolean(1),time(r,2)));
    }

    public long refundPending(DashboardFilter f) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM don_hang d WHERE "+scope(f,"ngay_tao")
            +" AND EXISTS (SELECT 1 FROM thanh_toan t WHERE t.ma_don_hang=d.ma_don_hang AND t.trang_thai='REFUND_PENDING')",params(f),Long.class);
    }

    public List<DashboardData.Audit> audits(DashboardFilter f, String severity) {
        var parameters=params(f).addValue("severity",severity);
        return jdbc.query("""
            SELECT ma_canh_bao,loai_canh_bao,muc_do,endpoint,da_xu_ly,thoi_diem FROM nhat_ky_an_toan
            WHERE thoi_diem>=:start AND thoi_diem<:end
            """+(severity==null?"":" AND muc_do=:severity")+" ORDER BY thoi_diem DESC,ma_canh_bao DESC",parameters,
            (r,n)->new DashboardData.Audit(r.getLong(1),r.getString(2),r.getString(3),safeEndpoint(r.getString(4)),r.getBoolean(5),time(r,6)));
    }

    public List<PaymentRow> payments(DashboardFilter f) {
        return jdbc.query("SELECT trang_thai FROM thanh_toan WHERE ngay_tao>=:start AND ngay_tao<:end",params(f),
            (r,n)->new PaymentRow(r.getString(1)));
    }

    public DashboardData.Options options(DashboardFilter f) {
        List<DashboardData.Category> categories=jdbc.query("SELECT ma_danh_muc,ten_danh_muc,dip_le FROM danh_muc ORDER BY thu_tu_hien_thi,ma_danh_muc",
            (r,n)->new DashboardData.Category(r.getLong(1),r.getString(2),r.getString(3)));
        List<String> sources=jdbc.queryForList("SELECT DISTINCT LOWER(COALESCE(NULLIF(TRIM(utm_source),''),'direct')) FROM nhat_ky_hanh_vi WHERE thoi_diem>=:start AND thoi_diem<:end ORDER BY 1",params(f),String.class);
        List<String> provinces=jdbc.queryForList("SELECT DISTINCT s.tinh_thanh FROM diem_giao_hang s JOIN don_hang d ON d.ma_don_hang=s.ma_don_hang WHERE d.ngay_tao>=:start AND d.ngay_tao<:end ORDER BY 1",params(f),String.class);
        return new DashboardData.Options(categories,sources,provinces);
    }

    private static LocalDateTime time(ResultSet rs, int column) throws SQLException {
        var value=rs.getTimestamp(column); return value==null?null:value.toLocalDateTime();
    }

    static String safeEndpoint(String endpoint) {
        if (endpoint==null) return null;
        String path=endpoint.split("[?#]",2)[0];
        String[] parts=path.split("/");
        var verbs=java.util.Set.of("scan","webhook","payos","cancel","status","products","campaigns",
            "run","reminders","items","premium","designs","upload","qr","invoice");
        for (int i=4;i<parts.length;i++) if (!verbs.contains(parts[i])) parts[i]="{id}";
        return String.join("/",parts);
    }
}
