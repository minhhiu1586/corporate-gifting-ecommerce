package vn.quatangviet.backend.model.dto.dashboard;

import vn.quatangviet.backend.model.dto.analytics.BehaviorSummary;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** Aggregate/admin DTOs deliberately exclude names, addresses, IPs and raw audit details. */
public final class DashboardData {
    private DashboardData() { }

    public record Overview(DashboardFilter filters, BigDecimal doanhThu, long soDon, BigDecimal aov,
                           BigDecimal conversionRate, BigDecimal cartAbandonRate, BigDecimal qrScanRate,
                           long sessions, long convertingSessions, long addToCartSessions,
                           BigDecimal tienHangThuan, BigDecimal phiVanChuyen, BigDecimal phiThietKe,
                           QrReach qrReach, Premium premium, Cancellations cancellations,
                           String behaviorScope, String revenueBasis) { }

    public record Charts(DashboardFilter filters, List<MonthPoint> seasonalSeries, QrReach qrReach,
                         List<ComboPoint> comboBreakdown, List<ProductPoint> productBreakdown, List<GeoPoint> geoOrders,
                         List<BehaviorSummary.FunnelStep> utmFunnel,
                         List<BehaviorSummary.Attribution> attribution, List<Count> orderStates,
                         OrderPage orderDetails, Options options, String behaviorScope) { }

    public record MonthPoint(String month, long ordersCreated, long paidOrders, BigDecimal paymentValue) { }
    public record ComboPoint(long maDanhMuc, String name, String dipLe, long boxes, long orders,
                             BigDecimal lineValue, BigDecimal designFees, long premiumBoxes,
                             BigDecimal premiumSelectionRate) { }
    public record ProductPoint(long maHopQua, long maDanhMuc, String name, long boxes, long orders,
                               BigDecimal lineValue, BigDecimal designFees, long premiumBoxes,
                               BigDecimal premiumSelectionRate) { }
    public record GeoPoint(String name, long orders, long boxes, double longitude, double latitude) { }
    public record Count(String name, long value) { }
    public record QrReach(long issuedCodes, long activeOrders, long scannedOrders,
                          long validScans, long suspiciousScans, BigDecimal rate) { }
    public record Premium(BigDecimal paidValue, long paidTransactions, long renewals,
                           long activeMembers, LocalDateTime asOfExclusive) { }
    public record Cancellations(long automatic, long customer, long refundPendingOrders) { }
    public record Category(long id, String name, String dipLe) { }
    public record Options(List<Category> categories, List<String> sources, List<String> provinces) { }
    public record OrderPage(long total, int page, int limit, List<OrderDetail> items) { }
    public record OrderDetail(long id, String code, LocalDateTime createdAt, String status,
                              String source, boolean paid, BigDecimal total,
                              List<LineDetail> lines, List<String> provinces) { }
    public record LineDetail(String product, long quantity, BigDecimal amount) { }
    public record Security(LocalDateTime from, LocalDateTime toExclusive, String mucDo,
                           List<Count> thongKeCanhBao, List<Audit> danhSachLogMoiNhat,
                           BigDecimal tyLeLoiHmac, long hmacFailures, String hmacRateNote,
                           long unresolved, long failedPayments, long finalizedPayments,
                           BigDecimal paymentFailureRate, Map<String, Long> cancellationTypes) { }
    public record Audit(long id, String type, String severity, String endpoint,
                        boolean resolved, LocalDateTime occurredAt) { }
}
