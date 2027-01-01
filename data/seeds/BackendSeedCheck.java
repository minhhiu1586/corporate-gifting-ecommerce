import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.Entity;
import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;
import org.springframework.security.crypto.bcrypt.BCrypt;
import vn.quatangviet.backend.model.entity.*;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.service.order.PricingCalculator;
import vn.quatangviet.backend.service.order.ShippingCalculator;
import vn.quatangviet.backend.service.marketing.VoucherService;
import vn.quatangviet.backend.service.premium.PremiumService;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.time.LocalDateTime;
import java.util.*;

/** M1.3 only: real Hibernate mappings and real existing pricing classes, no HTTP or external APIs. */
public class BackendSeedCheck {
    static final ObjectMapper JSON = new ObjectMapper();
    static long checks = 0;

    static void require(boolean ok, String message) {
        if (!ok) throw new IllegalStateException(message);
        checks++;
    }

    static BigDecimal decimal(JsonNode row, String field) {
        return new BigDecimal(row.path(field).asText());
    }

    static void equal(BigDecimal actual, BigDecimal expected, String field) {
        require(actual.compareTo(expected) == 0, field + ": " + actual + " != " + expected);
    }

    public static void main(String[] args) throws Exception {
        String mode = args[0];
        JsonNode data = JSON.readTree(Files.readString(Path.of(args[1])));
        String database = data.path("config").path("database").asText();
        require(database.matches("corporate_gifting_m13_[a-zA-Z0-9_]+"), "Dedicated schema required");
        String url = System.getenv("M13_JDBC_URL");
        require(url != null && url.matches("jdbc:mysql://(127\\.0\\.0\\.1|localhost):[0-9]+/" + database + "(\\?.*)?"),
                "Only explicit local M1.3 JDBC URL is allowed");
        String user = System.getenv().getOrDefault("M13_MYSQL_USER", "app_user");
        String password = System.getenv().getOrDefault("MYSQL_PWD", "");
        if (mode.equals("create")) {
            try (var connection = DriverManager.getConnection(url, user, password)) {
                var names = connection.getMetaData().getTables(database, null, "%", new String[]{"TABLE"});
                while (names.next()) {
                    String name = names.getString("TABLE_NAME");
                    require(name.matches("[a-zA-Z0-9_]+"), "Unexpected table name");
                    try (var statement = connection.createStatement();
                         var count = statement.executeQuery("SELECT COUNT(*) FROM `" + name + "`")) {
                        count.next();
                        require(count.getLong(1) == 0, "Refusing Hibernate schema creation over populated tables");
                    }
                }
            }
        }
        Configuration configuration = new Configuration();
        Map<String, Class<?>> mapped = new LinkedHashMap<>();
        var source = Path.of(args[2]);
        try (var paths = Files.list(source.resolve("vn/quatangviet/backend/model/entity"))) {
            for (Path file : paths.filter(p -> p.toString().endsWith(".class")).sorted().toList()) {
                String name = file.getFileName().toString().replace(".class", "");
                Class<?> cls = Class.forName("vn.quatangviet.backend.model.entity." + name);
                if (cls.isAnnotationPresent(Entity.class)) {
                    configuration.addAnnotatedClass(cls);
                    mapped.put(cls.getAnnotation(jakarta.persistence.Table.class).name(), cls);
                }
            }
        }
        require(mapped.size() == 24, "Unexpected mapped entity count");
        configuration.setProperty("hibernate.connection.url", url);
        configuration.setProperty("hibernate.connection.username", user);
        configuration.setProperty("hibernate.connection.password", password);
        configuration.setProperty("hibernate.hbm2ddl.auto", mode.equals("create") ? "create-only" : "validate");
        configuration.setProperty("hibernate.hbm2ddl.halt_on_error", "true");
        configuration.setProperty("hibernate.show_sql", "false");
        try (SessionFactory factory = configuration.buildSessionFactory()) {
            if (!mode.equals("create")) {
                try (var session = factory.openSession()) {
                    for (var entry : mapped.entrySet()) {
                        long count = session.createSelectionQuery("select count(e) from " + entry.getValue().getSimpleName() + " e", Long.class)
                                .getSingleResult();
                        require(count == data.path("tables").path(entry.getKey()).size(), "JPA count mismatch: " + entry.getKey());
                    }
                    for (var draft : session.createSelectionQuery("from BanNhapDatHang", BanNhapDatHang.class).list()) {
                        require(draft.getDuLieu().items().size() == 1 && draft.getDuLieu().items().getFirst().soLuong() > 0,
                                "DraftSnapshot JSON did not deserialize through Hibernate");
                    }
                    long labels = session.createSelectionQuery("select p from HopQua p", HopQua.class).list().stream()
                            .mapToLong(p -> p.getDoiTuongNhan().size()).sum();
                    require(labels == data.path("tables").path("hop_qua_doi_tuong").size(), "JPA recipient collection mismatch");
                }
            }
        }
        if (!mode.equals("create")) verifyCalculators(data);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("mode", mode);
        result.put("hibernate_version", org.hibernate.Version.getVersionString());
        result.put("mapped_entities", mapped.size());
        try (var connection = DriverManager.getConnection(url, user, password);
             var statement = connection.createStatement();
             var tables = statement.executeQuery("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '" + database + "' AND table_type='BASE TABLE'")) {
            tables.next();
            require(tables.getInt(1) == 25, "Expected 25 actual Hibernate tables including the recipient collection");
            result.put("mapped_tables", tables.getInt(1));
        }
        result.put("checks_passed", checks);
        result.put("spring_boot_context_started", false);
        result.put("external_services_called", false);
        System.out.println("M13_RESULT=" + JSON.writeValueAsString(result));
    }

    static void verifyCalculators(JsonNode data) throws Exception {
        JsonNode tables = data.path("tables");
        Map<Long, HopQua> products = new HashMap<>();
        for (JsonNode row : tables.path("hop_qua")) {
            HopQua p = new HopQua();
            p.setMaHopQua(row.path("ma_hop_qua").asLong());
            p.setGiaCoBan(decimal(row, "gia_co_ban"));
            p.setTonKho(row.path("ton_kho").asInt());
            products.put(p.getMaHopQua(), p);
        }
        Map<Long, List<ChietKhauSoLuong>> tiers = new HashMap<>();
        for (JsonNode row : tables.path("chiet_khau_so_luong")) {
            ChietKhauSoLuong tier = new ChietKhauSoLuong();
            tier.setSoLuongToiThieu(row.path("so_luong_toi_thieu").asInt());
            tier.setPhanTramGiam(decimal(row, "phan_tram_giam"));
            tiers.computeIfAbsent(row.path("ma_hop_qua").asLong(), k -> new ArrayList<>()).add(tier);
        }
        tiers.values().forEach(list -> list.sort(Comparator.comparing(ChietKhauSoLuong::getSoLuongToiThieu)));
        var repository = (ChietKhauSoLuongRepository) Proxy.newProxyInstance(
                BackendSeedCheck.class.getClassLoader(), new Class[]{ChietKhauSoLuongRepository.class},
                (proxy, method, args) -> {
                    if (method.getName().equals("findByHopQua_MaHopQuaAndTrangThaiTrueOrderBySoLuongToiThieuAsc"))
                        return tiers.getOrDefault((Long) args[0], List.of());
                    throw new UnsupportedOperationException(method.getName());
                });
        Map<Long, JsonNode> designs = new HashMap<>(), vouchers = new HashMap<>();
        for (JsonNode row : tables.path("thiet_ke_ca_nhan")) designs.put(row.path("ma_thiet_ke").asLong(), row);
        for (JsonNode row : tables.path("ma_giam_gia")) vouchers.put(row.path("ma_voucher").asLong(), row);
        for (JsonNode order : tables.path("don_hang")) {
            LocalDateTime created = LocalDateTime.parse(order.path("ngay_tao").asText());
            // Supply historical membership eligibility; do not use today's date for 2026 orders.
            PremiumService membership = new PremiumService(null, null, null) {
                @Override public boolean isActive(Long userId) {
                    for (JsonNode row : tables.path("giao_dich_premium")) {
                        if (row.path("ma_nguoi_dung").asLong() == userId && !row.path("bat_dau_luc").isNull()
                                && !created.isBefore(LocalDateTime.parse(row.path("bat_dau_luc").asText()))
                                && created.isBefore(LocalDateTime.parse(row.path("het_han_luc").asText()))) return true;
                    }
                    return false;
                }
            };
            PricingCalculator pricing = new PricingCalculator(repository, membership);
            List<MucGioHang> cart = new ArrayList<>();
            for (JsonNode line : tables.path("chi_tiet_don")) {
                if (line.path("ma_don_hang").asLong() != order.path("ma_don_hang").asLong()) continue;
                MucGioHang item = new MucGioHang();
                item.setMaMucGioHang(line.path("ma_dong_don").asLong());
                item.setHopQua(products.get(line.path("ma_hop_qua").asLong()));
                item.setSoLuong(line.path("so_luong").asInt());
                if (!line.path("ma_thiet_ke").isNull()) {
                    JsonNode saved = designs.get(line.path("ma_thiet_ke").asLong());
                    ThietKeCaNhan design = new ThietKeCaNhan();
                    design.setDungGoiPremium(saved.path("dung_goi_premium").asBoolean());
                    design.setPhuPhiPremium(decimal(saved, "phu_phi_premium"));
                    item.setThietKeCaNhan(design);
                }
                cart.add(item);
            }
            CartResponse actual = pricing.calculateCart(order.path("ma_nguoi_dung").asLong(), cart);
            equal(actual.tamTinh(), decimal(order, "tam_tinh"), "tam_tinh");
            equal(actual.giamTheoSoLuong(), decimal(order, "giam_theo_so_luong"), "giam_theo_so_luong");
            equal(actual.tongPhuPhiPremium(), decimal(order, "tong_phu_phi_premium"), "tong_phu_phi_premium");
            require(actual.mienPhiPremium() == order.path("mien_phi_premium").asBoolean(), "Premium threshold mismatch");
            for (var calculated : actual.items()) {
                for (JsonNode line : tables.path("chi_tiet_don")) {
                    if (line.path("ma_dong_don").asLong() == calculated.maMucGioHang()) {
                        equal(calculated.thanhTien(), decimal(line, "thanh_tien"), "chi_tiet_don.thanh_tien");
                        equal(calculated.phuPhiPremium(), decimal(line, "phu_phi_premium"), "chi_tiet_don.phu_phi_premium");
                    }
                }
            }
            if (!order.path("ma_voucher").isNull()) {
                JsonNode row = vouchers.get(order.path("ma_voucher").asLong());
                MaGiamGia voucher = new MaGiamGia();
                voucher.setLoaiGiam(row.path("loai_giam").asText());
                voucher.setGiaTriGiam(decimal(row, "gia_tri_giam"));
                voucher.setGiamToiDa(decimal(row, "giam_toi_da"));
                equal(VoucherService.calculateDiscountAmount(voucher, actual.merchandiseTotal()), decimal(order, "giam_voucher"), "giam_voucher");
            }
        }
        JsonNode origin = data.path("config").path("warehouse");
        ShippingCalculator shipping = new ShippingCalculator(origin.get(0).asDouble(), origin.get(1).asDouble());
        for (JsonNode row : tables.path("diem_giao_hang")) {
            BigDecimal distance = shipping.haversineKm(row.path("vi_do").asDouble(), row.path("kinh_do").asDouble());
            equal(distance, decimal(row, "khoang_cach_km"), "khoang_cach_km");
            equal(shipping.calculateFee(distance, row.path("so_hop_giao").asInt()), decimal(row, "phi_van_chuyen"), "phi_van_chuyen");
        }
        Set<String> tested = new HashSet<>();
        for (JsonNode row : tables.path("nguoi_dung")) {
            String hash = row.path("mat_khau_bam").asText();
            if (tested.add(hash)) require(BCrypt.checkpw("M13Demo2026!", hash), "Demo BCrypt password does not match");
            require(hash.startsWith("$2a$10$"), "Unexpected BCrypt fixture format");
        }
    }
}
