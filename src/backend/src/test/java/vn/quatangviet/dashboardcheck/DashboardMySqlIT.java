package vn.quatangviet.dashboardcheck;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.quatangviet.backend.QuaTangVietApplication;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.sql.*;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

/** Opt-in only: owned local MySQL, actual HTTP/auth/dashboard, mocked external providers. */
@SpringBootTest(classes=QuaTangVietApplication.class,webEnvironment=SpringBootTest.WebEnvironment.DEFINED_PORT,
    properties={"server.port=8090","server.address=127.0.0.1","spring.jpa.hibernate.ddl-auto=create-only",
        "spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver","spring.datasource.username=root",
        "spring.datasource.password=","spring.jpa.show-sql=false",
        "spring.datasource.hikari.data-source-properties.useSSL=false",
        "spring.datasource.hikari.data-source-properties.allowPublicKeyRetrieval=true",
        "spring.datasource.hikari.data-source-properties.serverTimezone=Asia/Ho_Chi_Minh",
        "app.cookie.secure=false","app.cors.allowed-origins=http://localhost:3000,http://localhost:3001"})
@ActiveProfiles("test")
@MockitoBean(types={vn.quatangviet.backend.service.payment.PaymentGateway.class,
    vn.quatangviet.backend.service.marketing.BrevoEmailService.class,
    vn.quatangviet.backend.service.design.MediaUploadService.class})
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class DashboardMySqlIT {
    static final String BASE="/api/v1/admin/dashboard/";
    static final String RANGE="from=2026-01-01&to=2026-12-31";
    static final String DEMO_EMAIL="m63-admin@example.invalid";
    static final String DEMO_PASSWORD="M63LocalDemo2027!";
    @Autowired JdbcTemplate jdbc;
    @Autowired TestRestTemplate http;
    @Autowired ObjectMapper json;
    @Autowired NguoiDungRepository users;
    @Autowired PasswordEncoder passwords;
    JsonNode fixture;
    String adminToken;

    @DynamicPropertySource static void mysql(DynamicPropertyRegistry r) {
        String url=System.getProperty("m63.mysql.url","");
        if (!url.equals("jdbc:mysql://127.0.0.1:3310/corporate_gifting_m63_24110173")) {
            throw new IllegalStateException("Only the owned M6.3 MySQL test schema/port is permitted");
        }
        r.add("spring.datasource.url",()->url);
    }

    @BeforeAll void prepare() throws Exception {
        fixture=json.readTree(Path.of("../../data/exports/m1-3-2026/fixture/dataset.json").toFile()).get("tables");
        try (Connection connection=Objects.requireNonNull(jdbc.getDataSource()).getConnection()) {
            Set<String> pending=new TreeSet<>(); fixture.fieldNames().forEachRemaining(pending::add);
            Set<String> inserted=new HashSet<>();
            while (!pending.isEmpty()) {
                int before=pending.size();
                for (String table:List.copyOf(pending)) {
                    assertTrue(table.matches("[a-z_]+"));
                    Set<String> parents=new HashSet<>();
                    try (ResultSet fks=connection.getMetaData().getImportedKeys(connection.getCatalog(),null,table)) {
                        while (fks.next()) parents.add(fks.getString("PKTABLE_NAME"));
                    }
                    if (!inserted.containsAll(parents)) continue;
                    JsonNode rows=fixture.get(table);
                    if (!rows.isEmpty()) {
                        List<String> columns=new ArrayList<>();rows.get(0).fieldNames().forEachRemaining(columns::add);
                        assertTrue(columns.stream().allMatch(c->c.matches("[a-z_]+")));
                        String sql="INSERT INTO `"+table+"` (`"+String.join("`,`",columns)+"`) VALUES ("
                            +String.join(",",Collections.nCopies(columns.size(),"?"))+")";
                        try (PreparedStatement statement=connection.prepareStatement(sql)) {
                            for (JsonNode row:rows) {
                                for (int i=0;i<columns.size();i++) {
                                    JsonNode v=row.get(columns.get(i));
                                    Object value=v.isNull()?null:v.isBoolean()?v.booleanValue():v.isIntegralNumber()?v.longValue():v.isContainerNode()?v.toString():v.asText();
                                    statement.setObject(i+1,value);
                                }
                                statement.addBatch();
                            }
                            statement.executeBatch();
                        }
                    }
                    inserted.add(table);pending.remove(table);
                }
                assertTrue(pending.size()<before,"Cyclic/unresolved foreign keys: "+pending);
            }
        }
        NguoiDung admin=new NguoiDung();admin.setEmail(DEMO_EMAIL);admin.setHoTen("Quản trị M6.3 giả lập");
        admin.setMatKhauBam(passwords.encode(DEMO_PASSWORD));admin.setVaiTro("ADMIN");admin.setTrangThai("ACTIVE");
        users.saveAndFlush(admin);
        adminToken=login(DEMO_EMAIL,DEMO_PASSWORD);
    }

    String login(String email,String password) {
        var response=http.postForEntity("/api/v1/auth/login",Map.of("email",email,"password",password),JsonNode.class);
        assertEquals(HttpStatus.OK,response.getStatusCode());return Objects.requireNonNull(response.getBody()).path("data").path("accessToken").asText();
    }
    ResponseEntity<JsonNode> get(String path,String token) {
        HttpHeaders h=new HttpHeaders();if (token!=null) h.setBearerAuth(token);
        // URI overload preserves already-encoded Vietnamese filter values (the String overload encodes % again).
        return http.exchange(java.net.URI.create(http.getRootUri()+BASE+path),HttpMethod.GET,new HttpEntity<>(h),JsonNode.class);
    }
    JsonNode data(String path) {
        var r=get(path,adminToken);assertEquals(HttpStatus.OK,r.getStatusCode(),()->String.valueOf(r.getBody()));
        return Objects.requireNonNull(r.getBody()).path("data");
    }

    @Test @Order(1) void seedTotalsAndPremiumAreIndependentOfJoinFanout() {
        JsonNode result=data("overview?"+RANGE);
        BigDecimal expected=BigDecimal.ZERO;long paid=0;
        for (JsonNode order:fixture.get("don_hang")) {
            if (Set.of("PAID","PREPARING","SHIPPING","DELIVERED").contains(order.path("trang_thai").asText())) {
                expected=expected.add(new BigDecimal(order.path("tong_thanh_toan").asText()));paid++;
            }
        }
        assertEquals(415,paid);assertEquals(paid,result.path("soDon").asLong());
        assertEquals(0,expected.compareTo(result.path("doanhThu").decimalValue()));
        assertEquals(43,result.path("premium").path("paidTransactions").asLong());
        assertEquals(20,result.path("premium").path("renewals").asLong());
        assertEquals(3,result.path("premium").path("activeMembers").asLong());
        assertEquals(950,result.path("qrReach").path("validScans").asLong());
        assertEquals(50,result.path("qrReach").path("suspiciousScans").asLong());
        assertEquals(15,result.path("cancellations").path("automatic").asLong());
        assertEquals(15,result.path("cancellations").path("customer").asLong());
    }

    @Test @Order(2) void allChartsAndSourceFiltersMatchFixture() {
        JsonNode charts=data("charts?"+RANGE);
        assertEquals(12,charts.path("seasonalSeries").size());
        assertEquals(450,charts.path("orderDetails").path("total").asLong());
        long[] stages={2000,1600,650,535,415};
        for (int i=0;i<stages.length;i++) assertEquals(stages[i],charts.path("utmFunnel").get(i).path("sessions").asLong());
        assertEquals(6,charts.path("comboBreakdown").size());
        Map<Long,JsonNode> designs=new HashMap<>();
        for (JsonNode design:fixture.get("thiet_ke_ca_nhan")) designs.put(design.path("ma_thiet_ke").asLong(),design);
        Set<Long> paidIds=new HashSet<>();
        for (JsonNode order:fixture.get("don_hang"))
            if (Set.of("PAID","PREPARING","SHIPPING","DELIVERED").contains(order.path("trang_thai").asText()))
                paidIds.add(order.path("ma_don_hang").asLong());
        Map<Long,long[]> quantities=new HashMap<>();
        Map<Long,BigDecimal[]> amounts=new HashMap<>();
        Map<Long,Set<Long>> productOrders=new HashMap<>();
        for (JsonNode line:fixture.get("chi_tiet_don")) {
            long orderId=line.path("ma_don_hang").asLong();
            if (!paidIds.contains(orderId)) continue;
            long productId=line.path("ma_hop_qua").asLong();
            long quantity=line.path("so_luong").asLong();
            BigDecimal fee=new BigDecimal(line.path("phu_phi_premium").asText());
            JsonNode design=designs.get(line.path("ma_thiet_ke").asLong());
            boolean premium=fee.signum()>0 || design!=null && (design.path("dung_goi_premium").asBoolean()
                || new BigDecimal(design.path("phu_phi_premium").asText()).signum()>0
                || !design.path("url_logo").asText("").isBlank() || !design.path("url_chu_ky").asText("").isBlank());
            long[] counts=quantities.computeIfAbsent(productId,id->new long[2]);
            counts[0]+=quantity;if (premium) counts[1]+=quantity;
            BigDecimal[] values=amounts.computeIfAbsent(productId,id->new BigDecimal[]{BigDecimal.ZERO,BigDecimal.ZERO});
            values[0]=values[0].add(new BigDecimal(line.path("thanh_tien").asText()));values[1]=values[1].add(fee);
            productOrders.computeIfAbsent(productId,id->new HashSet<>()).add(orderId);
        }
        assertEquals(quantities.size(),charts.path("productBreakdown").size());
        for (JsonNode product:charts.path("productBreakdown")) {
            long id=product.path("maHopQua").asLong();long[] counts=quantities.get(id);
            assertEquals(counts[0],product.path("boxes").asLong());assertEquals(counts[1],product.path("premiumBoxes").asLong());
            assertEquals(productOrders.get(id).size(),product.path("orders").asLong());
            assertEquals(0,amounts.get(id)[0].compareTo(product.path("lineValue").decimalValue()));
            assertEquals(0,amounts.get(id)[1].compareTo(product.path("designFees").decimalValue()));
            BigDecimal expectedRate=BigDecimal.valueOf(counts[1]).multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(counts[0]),2,java.math.RoundingMode.HALF_UP);
            assertEquals(0,expectedRate.compareTo(product.path("premiumSelectionRate").decimalValue()));
        }
        long expected=0;BigDecimal value=BigDecimal.ZERO;
        for (JsonNode order:fixture.get("don_hang")) {
            if ("google".equals(order.path("nguon_utm").asText()) && Set.of("PAID","PREPARING","SHIPPING","DELIVERED").contains(order.path("trang_thai").asText())) {
                expected++;value=value.add(new BigDecimal(order.path("tong_thanh_toan").asText()));
            }
        }
        JsonNode selected=data("overview?"+RANGE+"&utmSource=google");
        assertEquals(expected,selected.path("soDon").asLong());assertEquals(0,value.compareTo(selected.path("doanhThu").decimalValue()));
        JsonNode impossible=data("overview?"+RANGE+"&utmSource=unknown%27%20OR%201%3D1--");
        assertEquals(0,impossible.path("soDon").asLong());
    }

    @Test @Order(3) void securityHasRealCountsAndNoInventedHmacRate() {
        JsonNode security=data("security-monitor?"+RANGE);
        long logs=0;for (JsonNode row:security.path("thongKeCanhBao")) logs+=row.path("value").asLong();
        assertEquals(100,logs);assertTrue(security.path("tyLeLoiHmac").isNull());
        assertFalse(security.toString().contains("ipBam"));assertFalse(security.toString().contains("chiTiet"));
        JsonNode empty=data("overview?from=2025-01-01&to=2025-01-31");
        assertEquals(0,empty.path("soDon").asLong());assertTrue(empty.path("conversionRate").isNull());
    }

    @Test @Order(4) void actualJwtAuthenticationEnforcesAdminRole() {
        assertEquals(HttpStatus.UNAUTHORIZED,get("overview?"+RANGE,null).getStatusCode());
        String customer=login(fixture.path("nguoi_dung").get(0).path("email").asText(),"M13Demo2026!");
        assertEquals(HttpStatus.FORBIDDEN,get("charts?"+RANGE,customer).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST,get("charts?"+RANGE+"&page=0",adminToken).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST,get("overview?from=bad&to=2026-12-31",adminToken).getStatusCode());
    }

    @Test @Order(5) void crossFiltersPaginationAndSeverityUseActualDatabase() {
        JsonNode first=data("charts?"+RANGE+"&limit=1");
        JsonNode second=data("charts?"+RANGE+"&limit=1&page=2");
        assertNotEquals(first.path("orderDetails").path("items").get(0).path("id"),
            second.path("orderDetails").path("items").get(0).path("id"));
        JsonNode january=data("charts?from=2026-01-01&to=2026-01-31");
        long expectedJanuary=0;
        for (JsonNode order:fixture.get("don_hang"))
            if (order.path("ngay_tao").asText().startsWith("2026-01")) expectedJanuary++;
        assertEquals(expectedJanuary,january.path("orderDetails").path("total").asLong());
        assertEquals(1,january.path("seasonalSeries").size());
        long category=first.path("comboBreakdown").get(0).path("maDanhMuc").asLong();
        JsonNode categoryCharts=data("charts?"+RANGE+"&nhomCombo="+category);
        assertEquals(1,categoryCharts.path("comboBreakdown").size());
        assertEquals(category,categoryCharts.path("comboBreakdown").get(0).path("maDanhMuc").asLong());
        assertFalse(categoryCharts.path("productBreakdown").isEmpty());
        for (JsonNode product:categoryCharts.path("productBreakdown")) assertEquals(category,product.path("maDanhMuc").asLong());
        String province=first.path("geoOrders").get(0).path("name").asText();
        Set<Long> provincialOrders=new HashSet<>();
        for (JsonNode shipment:fixture.get("diem_giao_hang"))
            if (province.equals(shipment.path("tinh_thanh").asText())) provincialOrders.add(shipment.path("ma_don_hang").asLong());
        JsonNode provinceCharts=data("charts?"+RANGE+"&tinhThanh="+
            java.net.URLEncoder.encode(province,java.nio.charset.StandardCharsets.UTF_8));
        assertEquals(provincialOrders.size(),provinceCharts.path("orderDetails").path("total").asLong());
        assertEquals(1,provinceCharts.path("geoOrders").size());
        JsonNode high=data("security-monitor?"+RANGE+"&mucDo=HIGH");
        assertFalse(high.path("danhSachLogMoiNhat").isEmpty());
        for (JsonNode log:high.path("danhSachLogMoiNhat")) assertEquals("HIGH",log.path("severity").asText());
    }
}
