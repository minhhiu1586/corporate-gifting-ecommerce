package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import vn.quatangviet.backend.service.premium.PremiumService;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.order.CartItemAddRequest;
import vn.quatangviet.backend.model.dto.order.CartItemUpdateRequest;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.ThietKeCaNhanRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock private PremiumService premium;

    @Mock private MucGioHangRepository items;
    @Mock private HopQuaRepository products;
    @Mock private ThietKeCaNhanRepository designs;
    @Mock private NguoiDungRepository users;
    @Mock private ChietKhauSoLuongRepository discounts;

    private final NguoiDung user = new NguoiDung();
    private final HopQua gift = new HopQua();
    private CartService cart;

    @BeforeEach
    void setUp() {
        user.setMaNguoiDung(1L);
        gift.setMaHopQua(2L);
        gift.setTenHopQua("Hộp quà Tết");
        gift.setDanhMuc(new vn.quatangviet.backend.model.entity.DanhMuc());
        gift.setGiaCoBan(new BigDecimal("100000"));
        gift.setTonKho(10);
        when(users.findLockedByMaNguoiDung(1L)).thenReturn(Optional.of(user));
        cart = new CartService(items, products, designs, users, new PricingCalculator(discounts, premium));
    }

    @Test
    void rejectsDesignForAnotherProduct() {
        var design = design(11L);
        var other = new HopQua();
        other.setMaHopQua(3L);
        design.setHopQua(other);
        assertRejected(design, ErrorCode.DESIGN_PRODUCT_MISMATCH);
    }

    @Test
    void hidesDesignOwnedByAnotherCustomer() {
        var design = design(11L);
        var other = new NguoiDung();
        other.setMaNguoiDung(9L);
        design.setNguoiDung(other);
        assertRejected(design, ErrorCode.DESIGN_NOT_FOUND);
    }

    @Test
    void rejectsDesignWhenCustomizationIsDisabled() {
        gift.setChoPhepCaNhanHoa(false);
        assertRejected(design(11L), ErrorCode.PRODUCT_NOT_CUSTOMIZABLE);
    }

    private void assertRejected(ThietKeCaNhan design, ErrorCode expected) {
        when(products.findById(2L)).thenReturn(Optional.of(gift));
        when(designs.findById(11L)).thenReturn(Optional.of(design));
        var request = new CartItemAddRequest(2L, 11L, 1);
        var error = assertThrows(AppException.class, () -> cart.addItem(1L, request));
        assertThat(error.getErrorCode()).isEqualTo(expected);
        verify(items, never()).save(any());
    }

    @Test
    void addingAnotherDesign_countsAllBoxesOfSameProduct() {
        prepareAddition(line(7, design(11L)));
        when(designs.findById(12L)).thenReturn(Optional.of(design(12L)));

        var error = assertThrows(AppException.class, () -> cart.addItem(1L, new CartItemAddRequest(2L, 12L, 6)));

        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.OUT_OF_STOCK);
        assertThat(error.getMessage()).isEqualTo("Bạn chỉ có thể thêm 3 hộp nữa");
        verify(items, never()).save(any());
    }

    @Test
    void addingAtLimit_mergesOnlyMatchingLineAndCountsWholeCart() {
        var plain = line(2, null);
        var custom = line(5, design(11L));
        var other = line(4, null);
        other.setHopQua(new HopQua());
        other.getHopQua().setMaHopQua(3L);
        other.getHopQua().setGiaCoBan(BigDecimal.TEN);
        prepareAddition(plain, custom, other);
        when(items.save(plain)).thenReturn(plain);

        var result = cart.addItem(1L, new CartItemAddRequest(2L, null, 3));

        assertThat(plain.getSoLuong()).isEqualTo(5);
        assertThat(custom.getSoLuong()).isEqualTo(5);
        assertThat(result.tongSoLuongGio()).isEqualTo(14);
        assertThat(gift.getTonKho()).isEqualTo(10);
    }

    @Test
    void addingWhenSoldOut_keepsCartUnchanged() {
        gift.setTonKho(0);
        prepareAddition();
        var error = assertThrows(AppException.class, () -> cart.addItem(1L, new CartItemAddRequest(2L, null, 1)));
        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.OUT_OF_STOCK);
        assertThat(error.getMessage()).isEqualTo("Hộp quà Tết đã hết hàng");
        verify(items, never()).save(any());
    }

    @Test
    void update_replacesOldQuantityAndKeepsOtherDesign() {
        var plain = prepareUpdate();
        var result = cart.updateItem(1L, 5L, new CartItemUpdateRequest(3));
        assertThat(plain.getSoLuong()).isEqualTo(3);
        assertThat(result.tongTienMoi()).isEqualByComparingTo("1000000");
    }

    @Test
    void updateAboveLimit_reportsMaximumForThisLine() {
        var plain = prepareUpdate();
        var error = assertThrows(AppException.class, () -> cart.updateItem(1L, 5L, new CartItemUpdateRequest(4)));
        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.OUT_OF_STOCK);
        assertThat(error.getMessage()).contains("3 hộp");
        assertThat(plain.getSoLuong()).isEqualTo(2);
        verify(items, never()).save(any());
    }

    @Test
    void updateDiscontinuedProduct_rejectsChange() {
        gift.setTrangThai("INACTIVE");
        prepareUpdate();
        var error = assertThrows(AppException.class, () -> cart.updateItem(1L, 5L, new CartItemUpdateRequest(3)));
        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.PRODUCT_UNAVAILABLE);
        verify(items, never()).save(any());
    }

    private void prepareAddition(MucGioHang... lines) {
        when(products.findById(2L)).thenReturn(Optional.of(gift));
        when(items.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(lines));
    }

    private MucGioHang prepareUpdate() {
        var plain = line(2, null);
        when(items.findById(5L)).thenReturn(Optional.of(plain));
        when(items.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(1L)).thenReturn(List.of(plain, line(7, design(11L))));
        return plain;
    }

    private ThietKeCaNhan design(Long id) {
        var design = new ThietKeCaNhan();
        design.setMaThietKe(id);
        design.setNguoiDung(user);
        design.setHopQua(gift);
        return design;
    }

    private MucGioHang line(int quantity, ThietKeCaNhan design) {
        var item = new MucGioHang();
        item.setNguoiDung(user);
        item.setHopQua(gift);
        item.setThietKeCaNhan(design);
        item.setSoLuong(quantity);
        return item;
    }
}
