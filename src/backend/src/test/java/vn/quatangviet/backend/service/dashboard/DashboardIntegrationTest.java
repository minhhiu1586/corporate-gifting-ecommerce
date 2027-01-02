package vn.quatangviet.backend.service.dashboard;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.model.dto.dashboard.DashboardFilter;
import vn.quatangviet.backend.repository.analytics.NhatKyHanhViRepository;
import vn.quatangviet.backend.repository.dashboard.DashboardRepository;
import vn.quatangviet.backend.service.analytics.BehaviorAnalyticsService;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@MockitoBean(types={vn.quatangviet.backend.service.payment.PaymentGateway.class,
    vn.quatangviet.backend.service.marketing.BrevoEmailService.class,
    vn.quatangviet.backend.service.design.MediaUploadService.class})
@Transactional
class DashboardIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired DashboardService service;
    @Autowired MockMvc mvc;
    @Autowired BehaviorAnalyticsService behavior;
    @Autowired NhatKyHanhViRepository events;

    private DashboardService demoDashboard() {
        DashboardRepository repository = new DashboardRepository(new NamedParameterJdbcTemplate(jdbc));
        ReflectionTestUtils.setField(repository, "demoReports", true);
        return new DashboardService(repository, behavior);
    }

    private void prepareDemoOrder() {
        jdbc.update("UPDATE don_hang SET so_don_hang='QTV-M13-2026-0001' WHERE ma_don_hang=9001");
        jdbc.update("UPDATE thanh_toan SET cong_thanh_toan='DEMO', ma_giao_dich='SIM-M13-2026-000001', chu_ky_hmac_hop_le=FALSE WHERE ma_don_hang=9001");
    }

    @Test void demoOrderCountsOnceInTheFunnelAndSourceButNeverAuthorizesPayment() {
        prepareDemoOrder();
        jdbc.update("INSERT INTO nhat_ky_hanh_vi(ma_nguoi_dung,ma_phien,loai_su_kien,ma_doi_tuong,utm_source,loai_thiet_bi,ip_bam,thoi_diem) VALUES(9001,'repeat','purchase',9001,'email','desktop','synthetic','2026-01-10 10:06:00')");
        DashboardService demo = demoDashboard();
        var google = filter("google",null,null);
        var report = demo.charts(google,1,10);
        assertEquals(1, demo.overview(google).convertingSessions());
        assertEquals(1, report.attribution().getFirst().orders());
        assertEquals(0, report.attribution().getFirst().paymentValue().compareTo(new BigDecimal("1200000")));
        assertEquals(0, demo.charts(filter("email",null,null),1,10).attribution().getFirst().orders());
        assertEquals(0, service.overview(google).convertingSessions());
        assertTrue(events.findVerifiedPurchases(java.util.List.of(9001L)).isEmpty());
    }

    @Test void demoReportsExcludeInvalidPaymentsAndUnsignedPayOs() {
        prepareDemoOrder();
        DashboardService demo = demoDashboard();
        var google = filter("google",null,null);
        jdbc.update("UPDATE thanh_toan SET cong_thanh_toan='PAYOS' WHERE ma_don_hang=9001");
        assertEquals(0, demo.overview(google).convertingSessions());
        jdbc.update("UPDATE thanh_toan SET cong_thanh_toan='DEMO', so_tien=1 WHERE ma_don_hang=9001");
        assertEquals(0, demo.overview(google).convertingSessions());
        jdbc.update("UPDATE thanh_toan SET so_tien=1200000, ma_giao_dich='OTHER' WHERE ma_don_hang=9001");
        assertEquals(0, demo.overview(google).convertingSessions());
    }

    DashboardFilter filter(String source,Long category,String province) {
        return new DashboardFilter(LocalDate.of(2026,1,1),LocalDate.of(2026,12,31),null,source,category,province);
    }

    @BeforeEach void data() {
        jdbc.update("INSERT INTO nguoi_dung(ma_nguoi_dung,email,mat_khau_bam,ho_ten,vai_tro,trang_thai,so_lan_sai_mk,ngay_tao,ngay_cap_nhat) VALUES(9001,'dashboard@example.invalid','fixture','Khách giả lập','KHACH_HANG','ACTIVE',0,'2026-01-01','2026-01-01')");
        jdbc.update("INSERT INTO danh_muc(ma_danh_muc,ten_danh_muc,duong_dan_slug,dip_le,thu_tu_hien_thi,trang_thai,ngay_tao) VALUES(9001,'Quà Tết','test-tet','tet',1,TRUE,'2026-01-01'),(9002,'Quà Noel','test-noel','noel',2,TRUE,'2026-01-01')");
        for (int id:new int[]{9001,9002}) {
            jdbc.update("INSERT INTO hop_qua(ma_hop_qua,ma_danh_muc,ma_sku,ten_hop_qua,duong_dan_slug,gia_co_ban,ton_kho,cho_phep_ca_nhan_hoa,trang_thai,ngay_tao) VALUES(?,?,?,?,?,100000,100,TRUE,'ACTIVE','2026-01-01')",id,id,"TEST-"+id,"Quà "+id,"test-"+id);
        }
        for (int id=9001;id<=9005;id++) {
            String status=id==9002?"PENDING":id==9003?"CANCELLED":"DELIVERED";
            int amount=id==9001?1200000:id==9005?300000:100000;
            jdbc.update("INSERT INTO don_hang(ma_don_hang,ma_nguoi_dung,so_don_hang,tam_tinh,giam_theo_so_luong,giam_voucher,tong_phu_phi_premium,mien_phi_premium,tong_phi_ship,tong_thanh_toan,xuat_hoa_don_vat,trang_thai,huy_tu_dong,thoi_diem_huy,nguon_utm,ngay_tao) VALUES(?,9001,?,?,0,0,0,FALSE,0,?,FALSE,?,?,?,'google','2026-01-10 10:00:00')",
                id,"TEST-DASH-"+id,amount,amount,status,id==9003,id==9003?"2026-01-10 10:15:00":null);
            jdbc.update("INSERT INTO chi_tiet_don(ma_don_hang,ma_hop_qua,ten_hop_qua_luc_dat,so_luong,don_gia,phan_tram_giam,phu_phi_premium,thanh_tien) VALUES(?,9001,'Quà Tết',1,100000,0,0,100000)",id);
            jdbc.update("INSERT INTO thanh_toan(ma_don_hang,ma_giao_dich,cong_thanh_toan,so_tien,don_vi_tien_te,trang_thai,chu_ky_hmac_hop_le,thoi_diem_thanh_toan,ngay_tao) VALUES(?,?,'PAYOS',?,'VND',?,?,?,'2026-01-10 10:01:00')",
                id,"TEST-TX-"+id,amount,id==9002?"PENDING":id==9003?"REFUND_PENDING":"PAID",id!=9002 && id!=9004,id==9002?null:"2026-01-10 10:02:00");
        }
        jdbc.update("INSERT INTO thanh_toan(ma_don_hang,ma_giao_dich,cong_thanh_toan,so_tien,don_vi_tien_te,trang_thai,chu_ky_hmac_hop_le,thoi_diem_thanh_toan,ngay_tao) VALUES(9005,'TEST-TX-9005-RETRY','PAYOS',300000,'VND','PAID',TRUE,'2026-01-10 10:03:00','2026-01-10 10:01:00')");
        jdbc.update("INSERT INTO chi_tiet_don(ma_don_hang,ma_hop_qua,ten_hop_qua_luc_dat,so_luong,don_gia,phan_tram_giam,phu_phi_premium,thanh_tien) VALUES(9001,9002,'Quà Noel',2,100000,0,0,200000)");
        for (String province:new String[]{"Hà Nội","Hà Nội","TP. Hồ Chí Minh"}) {
            jdbc.update("INSERT INTO diem_giao_hang(ma_don_hang,ten_nguoi_nhan,sdt_nguoi_nhan,dia_chi_chi_tiet,tinh_thanh,vi_do,kinh_do,khoang_cach_km,so_hop_giao,phi_van_chuyen,trang_thai_giao) VALUES(9001,'KHÔNG TRẢ RA DTO','0900000000','KHÔNG TRẢ RA DTO',?,10.7,106.7,10,1,50000,'DELIVERED')",province);
        }
        for (String type:new String[]{"page_view","product_view","add_to_cart","begin_checkout","purchase"}) {
            jdbc.update("INSERT INTO nhat_ky_hanh_vi(ma_nguoi_dung,ma_phien,loai_su_kien,ma_doi_tuong,utm_source,loai_thiet_bi,ip_bam,thoi_diem) VALUES(9001,'dash-session',?,?, 'google','desktop','synthetic',?)",
                type,"purchase".equals(type)?9001:null,"2026-01-10 10:"+(type.equals("purchase")?"05":"00")+":00");
        }
        jdbc.update("INSERT INTO nhat_ky_an_toan(loai_canh_bao,muc_do,endpoint,chi_tiet,da_xu_ly,thoi_diem) VALUES('INVALID_PAYMENT_SIGNATURE','HIGH','/api/v1/orders/SECRET123?token=do-not-return','private',FALSE,'2026-01-10')");
        jdbc.update("INSERT INTO giao_dich_premium(ma_nguoi_dung,so_tien,ngay_tao,han_thanh_toan,thanh_toan_luc,bat_dau_luc,het_han_luc,da_nhac) VALUES(9001,99000,'2026-12-20','2026-12-20 00:15:00','2026-12-20 00:01:00','2026-12-20 00:01:00','2027-01-19 00:01:00',FALSE)");
    }

    @Test void orderValuesAreNotMultipliedByLinesShipmentsOrPayments() {
        var result=service.overview(filter(null,null,null));
        assertEquals(2,result.soDon());
        assertEquals(0,new BigDecimal("1500000").compareTo(result.doanhThu()));
        assertEquals(0,new BigDecimal("750000").compareTo(result.aov()));
        assertEquals(1,result.cancellations().automatic());
        assertEquals(1,result.cancellations().refundPendingOrders());
        assertEquals(0,new BigDecimal("99000").compareTo(result.premium().paidValue()));
        assertEquals(1,result.premium().activeMembers());
    }

    @Test void productAndProvinceFiltersPreserveWholeOrderSemantics() {
        var result=service.overview(filter("google",9002L,"Hà Nội"));
        assertEquals(1,result.soDon());
        assertEquals(0,new BigDecimal("1200000").compareTo(result.doanhThu()));
        var charts=service.charts(filter(null,null,null),1,10);
        assertEquals(12,charts.seasonalSeries().size());
        assertEquals(1,charts.geoOrders().stream().filter(g->g.name().equals("Hà Nội")).findFirst().orElseThrow().orders());
        assertEquals(5,charts.orderDetails().total());
        assertTrue(charts.options().categories().stream().anyMatch(c->c.id()==9002));
    }

    @Test void emptyPeriodHasNullRatesInsteadOfMisleadingZeroOrDivisionFailure() {
        var empty=service.overview(new DashboardFilter(LocalDate.of(2025,1,1),LocalDate.of(2025,1,31),null,null,null,null));
        assertEquals(0,empty.soDon());assertNull(empty.aov());assertNull(empty.conversionRate());assertNull(empty.qrScanRate());
        assertTrue(service.charts(new DashboardFilter(LocalDate.of(2025,1,1),LocalDate.of(2025,1,31),null,null,null,null),1,10).productBreakdown().isEmpty());
    }

    @Test void productDrillDownCountsFreePremiumAndDoesNotMultiplyByShipmentOrPaymentRows() {
        jdbc.update("INSERT INTO mau_thiep(ma_mau_thiep,ten_mau_thiep,dip_le,goi_premium,phu_phi_premium,trang_thai,ngay_tao) VALUES(9101,'Mẫu kiểm thử','tet',FALSE,0,TRUE,'2026-01-01')");
        jdbc.update("INSERT INTO thiet_ke_ca_nhan(ma_thiet_ke,ma_nguoi_dung,ma_hop_qua,ma_mau_thiep,du_lieu_canvas,dung_goi_premium,phu_phi_premium,yeu_thich,ngay_tao,ngay_cap_nhat) VALUES(9101,9001,9001,9101,'{}',TRUE,0,FALSE,'2026-01-01','2026-01-01')");
        jdbc.update("UPDATE chi_tiet_don SET ma_thiet_ke=9101 WHERE ma_don_hang=9001 AND ma_hop_qua=9001");
        jdbc.update("UPDATE chi_tiet_don SET phu_phi_premium=20000,thanh_tien=120000 WHERE ma_don_hang=9005");
        jdbc.update("INSERT INTO chi_tiet_don(ma_don_hang,ma_hop_qua,ten_hop_qua_luc_dat,so_luong,don_gia,phan_tram_giam,phu_phi_premium,thanh_tien) VALUES(9001,9001,'Tên cũ',2,100000,0,0,200000)");

        var charts=service.charts(filter(null,null,null),1,10);
        var product=charts.productBreakdown().stream().filter(p->p.maHopQua()==9001).findFirst().orElseThrow();
        assertEquals(4,product.boxes());
        assertEquals(2,product.premiumBoxes());
        assertEquals(2,product.orders());
        assertEquals(new BigDecimal("50.00"),product.premiumSelectionRate());
        assertEquals(0,new BigDecimal("420000").compareTo(product.lineValue()));
        assertEquals(0,new BigDecimal("20000").compareTo(product.designFees()));
        assertEquals("Quà 9001",product.name());
        assertEquals(3,service.charts(filter(null,null,"Hà Nội"),1,10).productBreakdown().stream()
            .filter(p->p.maHopQua()==9001).findFirst().orElseThrow().boxes());
        var category=service.charts(filter(null,9002L,null),1,10);
        assertEquals(1,category.productBreakdown().size());
        assertEquals(9002,category.productBreakdown().getFirst().maHopQua());
    }

    @Test void purchaseConversionIsExplicitlyDifferentFromCompletedFunnelConversion() {
        jdbc.update("DELETE FROM nhat_ky_hanh_vi WHERE loai_su_kien NOT IN ('page_view','purchase')");
        assertEquals(new BigDecimal("0.00"),service.overview(filter(null,null,null)).conversionRate());
        assertEquals(new BigDecimal("100.00"),service.charts(filter(null,null,null),1,10)
            .attribution().getFirst().conversionRate());
    }

    @Test void securityExcludesRawDetailsAndDoesNotInventHmacDenominator() {
        var result=service.security(filter(null,null,null),"HIGH");
        assertEquals(1,result.hmacFailures());assertNull(result.tyLeLoiHmac());
        assertEquals("/api/v1/orders/{id}",result.danhSachLogMoiNhat().getFirst().endpoint());
        assertThrows(AppException.class,()->service.security(filter(null,null,null),"DROP TABLE"));
    }

    @Test void rejectsInvalidRangeAndPagination() {
        assertThrows(AppException.class,()->new DashboardFilter(LocalDate.of(2026,2,1),LocalDate.of(2026,1,1),null,null,null,null));
        assertThrows(AppException.class,()->service.charts(filter(null,null,null),0,10));
    }

    @Test void unauthenticatedIsRejected() throws Exception {
        mvc.perform(get("/api/v1/admin/dashboard/overview?from=2026-01-01&to=2026-12-31")).andExpect(status().isUnauthorized());
    }

    @Test @WithMockUser(roles="KHACH_HANG") void customerCannotReadAdminData() throws Exception {
        mvc.perform(get("/api/v1/admin/dashboard/charts?from=2026-01-01&to=2026-12-31")).andExpect(status().isForbidden());
    }

    @Test @WithMockUser(roles="ADMIN") void realAdminEndpointsValidateInputsAndReturnContract() throws Exception {
        mvc.perform(get("/api/v1/admin/dashboard/overview?from=2026-01-01&to=2026-12-31"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.data.soDon").value(2));
        mvc.perform(get("/api/v1/admin/dashboard/charts?from=2026-01-01&to=2026-12-31"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.data.seasonalSeries.length()").value(12));
        mvc.perform(get("/api/v1/admin/dashboard/security-monitor?from=2026-01-01&to=2026-12-31"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.data.hmacFailures").value(1));
        mvc.perform(get("/api/v1/admin/dashboard/overview?from=bad&to=2026-12-31")).andExpect(status().isBadRequest());
    }
}
