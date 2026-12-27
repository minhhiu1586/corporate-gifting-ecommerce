package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.model.entity.ChietKhauSoLuong;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PricingCalculatorTest {

    @Mock
    private ChietKhauSoLuongRepository discounts;

    private PricingCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new PricingCalculator(discounts);
    }

    @Test
    void calculateCart_above10MillionAfterDiscount_waivesPremiumFee() {
        HopQua gift = createProduct(1L, new BigDecimal("1000000"));
        ThietKeCaNhan design = createDesign(new BigDecimal("25000"));
        MucGioHang item = createCartItem(1L, gift, design, 12);

        when(discounts.findByHopQua_MaHopQuaAndTrangThaiTrueOrderBySoLuongToiThieuAsc(1L))
                .thenReturn(List.of(createTier(10, new BigDecimal("10.00"))));

        CartResponse result = calculator.calculateCart(List.of(item));

        assertEquals(0, new BigDecimal("12000000").compareTo(result.tamTinh()));
        assertEquals(0, new BigDecimal("1200000").compareTo(result.giamTheoSoLuong()));
        assertTrue(result.mienPhiPremium());
        assertEquals(0, BigDecimal.ZERO.compareTo(result.tongPhuPhiPremium()));
        assertEquals(0, new BigDecimal("10800000").compareTo(result.tongTamTinhThanhToan()));
    }

    @Test
    void calculateCart_below10Million_keepsPremiumFee() {
        HopQua gift = createProduct(1L, new BigDecimal("500000"));
        ThietKeCaNhan design = createDesign(new BigDecimal("20000"));
        MucGioHang item = createCartItem(1L, gift, design, 5);

        when(discounts.findByHopQua_MaHopQuaAndTrangThaiTrueOrderBySoLuongToiThieuAsc(1L))
                .thenReturn(List.of(createTier(10, new BigDecimal("5.00"))));

        CartResponse result = calculator.calculateCart(List.of(item));

        assertEquals(0, new BigDecimal("2500000").compareTo(result.tamTinh()));
        assertEquals(0, BigDecimal.ZERO.compareTo(result.giamTheoSoLuong()));
        assertFalse(result.mienPhiPremium());
        assertEquals(0, new BigDecimal("100000").compareTo(result.tongPhuPhiPremium()));
        assertEquals(0, new BigDecimal("2600000").compareTo(result.tongTamTinhThanhToan()));
    }

    private HopQua createProduct(Long id, BigDecimal price) {
        HopQua hq = new HopQua();
        hq.setMaHopQua(id);
        hq.setTenHopQua("Hộp Quà Tết");
        hq.setDuongDanSlug("hop-qua-tet");
        hq.setGiaCoBan(price);
        hq.setTonKho(100);
        return hq;
    }

    private ThietKeCaNhan createDesign(BigDecimal premiumFee) {
        ThietKeCaNhan tk = new ThietKeCaNhan();
        tk.setMaThietKe(1L);
        tk.setPhuPhiPremium(premiumFee);
        return tk;
    }

    private MucGioHang createCartItem(Long id, HopQua gift, ThietKeCaNhan design, int qty) {
        MucGioHang item = new MucGioHang();
        item.setMaMucGioHang(id);
        item.setHopQua(gift);
        item.setThietKeCaNhan(design);
        item.setSoLuong(qty);
        return item;
    }

    private ChietKhauSoLuong createTier(int minQty, BigDecimal percent) {
        ChietKhauSoLuong tier = new ChietKhauSoLuong();
        tier.setSoLuongToiThieu(minQty);
        tier.setPhanTramGiam(percent);
        tier.setTrangThai(true);
        return tier;
    }
}
