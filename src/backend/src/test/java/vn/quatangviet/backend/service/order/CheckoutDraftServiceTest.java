package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionTemplate;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.checkout.CheckoutDraftData;
import vn.quatangviet.backend.model.dto.checkout.DraftShipment;
import vn.quatangviet.backend.model.dto.checkout.SaveDraftRequest;
import vn.quatangviet.backend.model.dto.order.CartItemAddRequest;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.order.BanNhapDatHangRepository;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.payment.PaymentGateway;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
@ActiveProfiles("test")
@MockitoBean(types = {PaymentGateway.class, BrevoEmailService.class, MediaUploadService.class})
class CheckoutDraftServiceTest {

    @Autowired private CheckoutDraftService drafts;
    @Autowired private BanNhapDatHangRepository saved;
    @Autowired private NguoiDungRepository users;
    @Autowired private CartService cart;
    @Autowired private DanhMucRepository categories;
    @Autowired private HopQuaRepository products;
    @Autowired private TransactionTemplate transactions;
    @Autowired private JdbcTemplate sql;

    private Long owner;
    private Long productId;

    @BeforeEach
    void prepareCart() {
        String code = UUID.randomUUID().toString().substring(0, 12);
        var category = new DanhMuc();
        category.setDuongDanSlug(code);
        category.setTenDanhMuc("Quà thử");
        var product = new HopQua();
        product.setDanhMuc(categories.save(category));
        product.setMaSku(code);
        product.setDuongDanSlug(code);
        product.setTenHopQua("Quà thử");
        product.setTonKho(10);
        product.setGiaCoBan(new BigDecimal("200000"));
        productId = products.save(product).getMaHopQua();
        owner = customer();
        cart.addItem(owner, new CartItemAddRequest(productId, null, 2));
    }

    @Test
    void deletingAccountRemovesOnlyItsDraftAndLockingKeepsIt() {
        var first = drafts.save(owner, request(null, "090"));
        Long other = customer();
        cart.addItem(other, new CartItemAddRequest(productId, null, 1));
        var second = drafts.save(other, request(null, "091"));

        sql.update("update nguoi_dung set khoa_den_luc=? where ma_nguoi_dung=?", LocalDateTime.now().plusHours(1), other);
        assertThat(saved.findById(other).orElseThrow().getPhienBan()).isEqualTo(second.phienBan());
        sql.update("delete from muc_gio_hang where ma_nguoi_dung=?", other);
        assertThat(sql.update("delete from nguoi_dung where ma_nguoi_dung=?", other)).isOne();
        assertThat(saved.existsById(other)).isFalse();
        assertThat(saved.findById(owner).orElseThrow().getPhienBan()).isEqualTo(first.phienBan());
    }

    @Test
    void restoresPartialRowsWithoutExtendingExpiry() {
        var first = drafts.save(owner, request(null, "090"));
        var restored = drafts.get(owner);
        var repeat = drafts.save(owner, request(first.phienBan(), "090"));
        assertThat(restored.duLieu()).isEqualTo(first.duLieu());
        assertThat(restored.hetHanLuc()).isEqualTo(first.ngayCapNhat().plusHours(12));
        assertThat(repeat.hetHanLuc()).isEqualTo(first.hetHanLuc());
        assertThat(repeat.phienBan()).isEqualTo(first.phienBan());
        assertThat(restored.kiemTra().gioHangThayDoi()).isFalse();
        assertThat(restored.kiemTra().canPhanBoLai()).isTrue();
        assertThat(restored.kiemTra().phiGiaoHang()).isNull();
        assertThat(restored.kiemTra().voucher().hopLe()).isFalse();
        assertThat(restored.kiemTra().voucher().soTienGiam()).isZero();
    }

    @Test
    void checksPriceQuantityAndStockWithoutReservingAnything() {
        drafts.save(owner, request(null, "090"));
        cart.addItem(owner, new CartItemAddRequest(productId, null, 1));
        var product = products.findById(productId).orElseThrow();
        assertThat(product.getTonKho()).isEqualTo(10);
        product.setTonKho(2);
        product.setGiaCoBan(new BigDecimal("250000"));
        products.save(product);
        var review = drafts.get(owner).kiemTra();
        assertThat(review.gioHangThayDoi()).isTrue();
        assertThat(review.gioHang().tamTinh()).isEqualByComparingTo("750000");
        assertThat(review.loiTonKho()).hasSize(1);
        assertThat(review.canPhanBoLai()).isTrue();
        assertThat(products.findById(productId).orElseThrow().getTonKho()).isEqualTo(2);
    }

    @Test
    void discardIsPrivateAndAnOldVersionCannotOverwriteNewData() {
        var first = drafts.save(owner, request(null, "090"));
        Long other = customer();
        assertThat(drafts.get(other).coBanNhap()).isFalse();
        drafts.discard(other, first.phienBan());
        assertThat(drafts.get(owner).coBanNhap()).isTrue();
        drafts.discard(owner, first.phienBan());
        assertThat(drafts.get(owner).coBanNhap()).isFalse();
        assertThat(cart.getCart(owner).tongSoLuong()).isEqualTo(2);
        var latest = drafts.save(owner, request(null, "098"));
        assertThrows(AppException.class, () -> drafts.discard(owner, first.phienBan()));
        assertThrows(AppException.class, () -> drafts.save(owner, request(first.phienBan(), "097")));
        assertThat(drafts.get(owner).phienBan()).isEqualTo(latest.phienBan());
    }

    @Test
    void expiredDataIsHiddenBeforeCleanupAndCanBeReplaced() {
        drafts.save(owner, request(null, "090"));
        expireDraft();
        assertThat(drafts.get(owner).coBanNhap()).isFalse();
        var replacement = drafts.save(owner, request(null, "098"));
        drafts.removeExpired();
        assertThat(drafts.get(owner).phienBan()).isEqualTo(replacement.phienBan());
        expireDraft();
        drafts.removeExpired();
        assertThat(saved.existsById(owner)).isFalse();
    }

    @Test
    void onlyOneTabCanUpdateTheSameVersion() throws Exception {
        var first = drafts.save(owner, request(null, "090"));
        var start = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> saveTogether(first.phienBan(), "091", start));
            var b = pool.submit(() -> saveTogether(first.phienBan(), "092", start));
            assertThat(List.of(a.get(10, TimeUnit.SECONDS), b.get(10, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(true, false);
        }
        assertThat(drafts.get(owner).phienBan()).isNotEqualTo(first.phienBan());
    }

    private boolean saveTogether(String version, String phone, CyclicBarrier start) throws Exception {
        start.await(5, TimeUnit.SECONDS);
        try {
            drafts.save(owner, request(version, phone));
            return true;
        } catch (AppException ex) {
            assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.DRAFT_CONFLICT);
            return false;
        }
    }

    private void expireDraft() {
        transactions.executeWithoutResult(status -> {
            var draft = saved.findById(owner).orElseThrow();
            draft.update(draft.getDuLieu(), LocalDateTime.now().minusHours(13));
            assertThat(draft.isExpired(draft.getHetHanLuc())).isTrue();
        });
    }

    private Long customer() {
        var user = new NguoiDung();
        user.setEmail(UUID.randomUUID() + "@example.com");
        user.setHoTen("Nguyễn An");
        user.setVaiTro("DOANH_NGHIEP");
        user.setMatKhauBam("test");
        return users.save(user).getMaNguoiDung();
    }

    private SaveDraftRequest request(String version, String phone) {
        var first = new DraftShipment("An", phone, "12 Lê Lợi", "79", "26740", "TP.HCM",
                "Phường Sài Gòn", null, new BigDecimal("10.77"), new BigDecimal("106.7"), BigDecimal.ONE, null);
        var second = new DraftShipment("Bình", null, null, "01", "00004", null, null, null, null, null, null, null);
        var data = new CheckoutDraftData(List.of(first, second), "KHONGCO", true, "Công ty An", "03");
        return new SaveDraftRequest(version, data);
    }
}
