package vn.quatangviet.backend.service.dashboard;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.analytics.BehaviorSummary;
import vn.quatangviet.backend.model.dto.dashboard.DashboardData.*;
import vn.quatangviet.backend.model.dto.dashboard.DashboardFilter;
import vn.quatangviet.backend.repository.dashboard.DashboardRepository;
import vn.quatangviet.backend.repository.dashboard.DashboardRepository.*;
import vn.quatangviet.backend.service.analytics.BehaviorAnalyticsService;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class DashboardService {
    public static final String BEHAVIOR_SCOPE = "Phễu, CR và bỏ giỏ áp dụng khoảng ngày/nguồn truy cập; không lọc theo danh mục hoặc tỉnh vì thông tin giao hàng chỉ có sau khi tạo đơn.";
    public static final String REVENUE_BASIS = "Giá trị toàn bộ đơn tạo trong kỳ, có thanh toán VND hợp lệ trước hết kỳ và trạng thái hiện tại còn đủ điều kiện; gồm ship/phí thiết kế, không gồm gói thành viên, không phải doanh thu kế toán.";
    private final DashboardRepository repo;
    private final BehaviorAnalyticsService behavior;

    public DashboardService(DashboardRepository repo, BehaviorAnalyticsService behavior) {
        this.repo=repo; this.behavior=behavior;
    }

    private BehaviorSummary reportBehavior(DashboardFilter filter) {
        return behavior.summarize(filter.start(), filter.end(), filter.utmSource(), repo.demoPurchases(filter));
    }

    public Overview overview(DashboardFilter f) {
        List<OrderRow> orders=repo.orders(f);
        List<OrderRow> paid=orders.stream().filter(OrderRow::paid).toList();
        Set<Long> paidIds=paid.stream().map(OrderRow::id).collect(Collectors.toSet());
        BehaviorSummary funnel=reportBehavior(f);
        long cart=step(funnel,"add_to_cart"), converted=step(funnel,"purchase");
        BigDecimal value=sum(paid,OrderRow::amount);
        QrReach qr=qr(f,paidIds);
        var cancels=repo.cancellations(f);
        return new Overview(f,value,paid.size(),average(value,paid.size()),percent(converted,funnel.sessionCount()),
            percent(cart-converted,cart),qr.rate(),funnel.sessionCount(),converted,cart,
            sum(paid,OrderRow::merchandise),sum(paid,OrderRow::shipping),sum(paid,OrderRow::designFees),
            qr,premium(f),new Cancellations(cancels.stream().filter(CancelRow::automatic).count(),
                cancels.stream().filter(c->!c.automatic()).count(),repo.refundPending(f)),BEHAVIOR_SCOPE,REVENUE_BASIS);
    }

    public Charts charts(DashboardFilter f,int page,int limit) {
        if (page<1 || limit<1 || limit>50) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,"Trang phải từ 1, số dòng mỗi trang từ 1 đến 50");
        }
        List<OrderRow> orders=repo.orders(f);
        Set<Long> paid=orders.stream().filter(OrderRow::paid).map(OrderRow::id).collect(Collectors.toSet());
        List<LineRow> lines=repo.lines(f);
        List<ShipmentRow> ships=repo.shipments(f);
        var months=new LinkedHashMap<YearMonth,List<OrderRow>>();
        for (YearMonth m=YearMonth.from(f.from());!m.isAfter(YearMonth.from(f.to()));m=m.plusMonths(1)) months.put(m,new ArrayList<>());
        orders.forEach(o->months.get(YearMonth.from(o.created())).add(o));
        List<MonthPoint> seasonal=months.entrySet().stream().map(e->{
            var selected=e.getValue().stream().filter(OrderRow::paid).toList();
            return new MonthPoint(e.getKey().toString(),e.getValue().size(),selected.size(),sum(selected,OrderRow::amount));
        }).toList();
        Map<Long,List<LineRow>> byCategory=lines.stream().filter(l->paid.contains(l.orderId()))
            .collect(Collectors.groupingBy(LineRow::categoryId,TreeMap::new,Collectors.toList()));
        List<ComboPoint> combo=byCategory.entrySet().stream().map(e->{
            var ls=e.getValue(); var first=ls.getFirst();
            long boxes=ls.stream().mapToLong(LineRow::quantity).sum();
            long premiumBoxes=ls.stream().filter(LineRow::premium).mapToLong(LineRow::quantity).sum();
            return new ComboPoint(e.getKey(),first.category(),first.occasion(),boxes,
                ls.stream().map(LineRow::orderId).distinct().count(),sum(ls,LineRow::amount),sum(ls,LineRow::designFees),
                premiumBoxes,percent(premiumBoxes,boxes));
        }).sorted(Comparator.comparingLong(ComboPoint::boxes).reversed().thenComparingLong(ComboPoint::maDanhMuc)).toList();
        Map<Long,List<LineRow>> byProduct=lines.stream().filter(l->paid.contains(l.orderId()))
            .collect(Collectors.groupingBy(LineRow::productId,TreeMap::new,Collectors.toList()));
        List<ProductPoint> products=byProduct.entrySet().stream().map(e->{
            var ls=e.getValue(); var first=ls.getFirst();
            long boxes=ls.stream().mapToLong(LineRow::quantity).sum();
            long premiumBoxes=ls.stream().filter(LineRow::premium).mapToLong(LineRow::quantity).sum();
            return new ProductPoint(e.getKey(),first.categoryId(),first.currentProductName(),boxes,
                ls.stream().map(LineRow::orderId).distinct().count(),sum(ls,LineRow::amount),sum(ls,LineRow::designFees),
                premiumBoxes,percent(premiumBoxes,boxes));
        }).sorted(Comparator.comparingLong(ProductPoint::boxes).reversed().thenComparingLong(ProductPoint::maHopQua)).toList();
        Map<String,List<ShipmentRow>> byProvince=ships.stream().filter(s->paid.contains(s.orderId()))
            .collect(Collectors.groupingBy(ShipmentRow::province,TreeMap::new,Collectors.toList()));
        List<GeoPoint> geo=byProvince.entrySet().stream().map(e->new GeoPoint(e.getKey(),
            e.getValue().stream().map(ShipmentRow::orderId).distinct().count(),e.getValue().stream().mapToLong(ShipmentRow::boxes).sum(),
            e.getValue().stream().mapToDouble(ShipmentRow::longitude).average().orElse(0),
            e.getValue().stream().mapToDouble(ShipmentRow::latitude).average().orElse(0))).toList();
        var stateCounts=orders.stream().collect(Collectors.groupingBy(OrderRow::status,TreeMap::new,Collectors.counting()));
        List<Count> states=stateCounts.entrySet().stream().map(e->new Count(e.getKey(),e.getValue())).toList();
        Map<Long,List<LineRow>> byOrder=lines.stream().collect(Collectors.groupingBy(LineRow::orderId));
        Map<Long,List<ShipmentRow>> orderShips=ships.stream().collect(Collectors.groupingBy(ShipmentRow::orderId));
        List<OrderDetail> details=orders.stream().skip((long)(page-1)*limit).limit(limit).map(o->new OrderDetail(
            o.id(),o.code(),o.created(),o.status(),o.source(),o.paid(),o.amount(),
            byOrder.getOrDefault(o.id(),List.of()).stream().map(l->new LineDetail(l.product(),l.quantity(),l.amount())).toList(),
            orderShips.getOrDefault(o.id(),List.of()).stream().map(ShipmentRow::province).distinct().sorted().toList())).toList();
        BehaviorSummary funnel=reportBehavior(f);
        return new Charts(f,seasonal,qr(f,paid),combo,products,geo,funnel.funnel(),funnel.attribution(),states,
            new OrderPage(orders.size(),page,limit,details),repo.options(f),BEHAVIOR_SCOPE);
    }

    public Security security(DashboardFilter f,String severity) {
        String level=severity==null || severity.isBlank()?null:severity.strip().toUpperCase(Locale.ROOT);
        if (level!=null && !Set.of("LOW","MEDIUM","HIGH","CRITICAL").contains(level)) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR,"mucDo","Mức độ cảnh báo không hợp lệ");
        }
        List<Audit> logs=repo.audits(f,level);
        var types=logs.stream().collect(Collectors.groupingBy(Audit::type,TreeMap::new,Collectors.counting()));
        List<Count> counts=types.entrySet().stream().map(e->new Count(e.getKey(),e.getValue())).toList();
        List<PaymentRow> payments=repo.payments(f);
        long failed=payments.stream().filter(p->"FAILED".equals(p.status())).count();
        long finalized=payments.stream().filter(p->Set.of("PAID","FAILED","REFUND_PENDING").contains(p.status())).count();
        var cancelled=repo.cancellations(f);
        return new Security(f.start(),f.end(),level,counts,logs.stream().limit(30).toList(),null,
            types.getOrDefault("INVALID_PAYMENT_SIGNATURE",0L),
            "Chưa có tổng số lần kiểm tra chữ ký webhook; không suy diễn tỷ lệ từ cờ mặc định của giao dịch chờ thanh toán.",
            logs.stream().filter(l->!l.resolved()).count(),failed,finalized,percent(failed,finalized),
            Map.of("automatic",cancelled.stream().filter(CancelRow::automatic).count(),
                   "customer",cancelled.stream().filter(c->!c.automatic()).count()));
    }

    private QrReach qr(DashboardFilter f,Set<Long> paidIds) {
        var codes=repo.qrCodes(f).stream().filter(q->paidIds.contains(q.orderId())).toList();
        Map<Long,QrRow> active=codes.stream().filter(q->q.active() && q.activatedAt()!=null && q.activatedAt().isBefore(f.end()))
            .collect(Collectors.toMap(QrRow::qrId,Function.identity()));
        Set<Long> activeOrders=active.values().stream().map(QrRow::orderId).collect(Collectors.toSet());
        Set<Long> scanned=new HashSet<>(); long normal=0,spam=0;
        for (ScanRow scan:repo.scans(f)) {
            QrRow qr=active.get(scan.qrId());
            if (qr==null || scan.time().isBefore(qr.activatedAt())) continue;
            if (scan.spam()) spam++;
            else { normal++;scanned.add(qr.orderId()); }
        }
        return new QrReach(codes.size(),activeOrders.size(),scanned.size(),normal,spam,percent(scanned.size(),activeOrders.size()));
    }

    private Premium premium(DashboardFilter f) {
        var rows=repo.premium(f); Set<Long> seen=new HashSet<>(),active=new HashSet<>();
        long renewals=0,paid=0; BigDecimal amount=BigDecimal.ZERO;
        for (PremiumRow p:rows) {
            if (p.starts()==null || p.expires()==null) continue;
            if (p.starts().isBefore(f.end()) && !p.expires().isBefore(f.end())) active.add(p.userId());
            boolean renewal=!seen.add(p.userId());
            if (!p.paidAt().isBefore(f.start())) {
                paid++; amount=amount.add(p.amount()); if (renewal) renewals++;
            }
        }
        return new Premium(amount,paid,renewals,active.size(),f.end());
    }

    private static long step(BehaviorSummary b,String name) {
        return b.funnel().stream().filter(s->name.equals(s.eventType())).mapToLong(BehaviorSummary.FunnelStep::sessions).findFirst().orElse(0);
    }

    public static BigDecimal percent(long numerator,long denominator) {
        return denominator==0?null:BigDecimal.valueOf(numerator).multiply(BigDecimal.valueOf(100)).divide(BigDecimal.valueOf(denominator),2,RoundingMode.HALF_UP);
    }

    private static BigDecimal average(BigDecimal amount,long count) {
        return count==0?null:amount.divide(BigDecimal.valueOf(count),0,RoundingMode.HALF_UP);
    }

    private static <T> BigDecimal sum(List<T> rows,Function<T,BigDecimal> value) {
        return rows.stream().map(value).reduce(BigDecimal.ZERO,BigDecimal::add);
    }
}
