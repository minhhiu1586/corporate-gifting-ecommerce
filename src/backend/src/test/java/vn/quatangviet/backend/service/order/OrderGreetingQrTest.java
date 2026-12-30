package vn.quatangviet.backend.service.order;

import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.design.DesignCreateRequest;
import vn.quatangviet.backend.model.dto.design.DesignCreateResponse;
import vn.quatangviet.backend.model.dto.design.GreetingQrDto;
import vn.quatangviet.backend.model.dto.order.*;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookRequest;
import vn.quatangviet.backend.model.entity.*;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.design.MauThiepRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.PhanBoGiaoHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.design.DesignService;
import vn.quatangviet.backend.service.design.GreetingService;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.payment.PaymentGateway;
import vn.quatangviet.backend.service.payment.PaymentService;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
@MockitoBean(types = {PaymentGateway.class, BrevoEmailService.class, MediaUploadService.class})
class OrderGreetingQrTest {

    @Autowired private CartService cart;
    @Autowired private OrderService checkout;
    @Autowired private OrderCancellationService cancellations;
    @Autowired private OrderQueryService queries;
    @Autowired private DesignService designs;
    @Autowired private GreetingService greetings;
    @Autowired private PaymentService paymentService;
    @Autowired private PaymentGateway gateway;
    @Autowired private NguoiDungRepository users;
    @Autowired private DanhMucRepository categories;
    @Autowired private HopQuaRepository products;
    @Autowired private MauThiepRepository templates;
    @Autowired private MaQrLoiChucRepository codes;
    @Autowired private DonHangRepository orders;
    @Autowired private PhanBoGiaoHangRepository allocations;
    @Autowired private ThanhToanRepository payments;

    private Long userId;
    private Long productId;
    private Long templateId;

    @BeforeEach
    void prepare() {
        String key = UUID.randomUUID().toString().substring(0, 12);
        var user = new NguoiDung();
        user.setEmail(key + "@example.com");
        user.setHoTen("Minh Anh");
        user.setMatKhauBam("test");
        userId = users.save(user).getMaNguoiDung();

        var category = new DanhMuc();
        category.setTenDanhMuc("Quà tặng");
        category.setDuongDanSlug(key);
        var product = new HopQua();
        product.setDanhMuc(categories.save(category));
        product.setMaSku(key);
        product.setDuongDanSlug(key);
        product.setTenHopQua("Hộp quà");
        product.setGiaCoBan(new BigDecimal("200000"));
        product.setTonKho(300);
        productId = products.save(product).getMaHopQua();

        var template = new MauThiep();
        template.setTenMauThiep("Thiệp hoa");
        template.setDipLe("Sinh nhật");
        templateId = templates.save(template).getMaMauThiep();
    }

    @Test
    void legacyOrderWithoutAllocationsKeepsShipmentTotals() {
        cart.addItem(userId, new CartItemAddRequest(productId, null, 2));
        var point = new OrderShipmentRequest("Nguyễn An", "0901234567", "12 Lê Lợi", null, null,
                "TP.HCM", BigDecimal.TEN, BigDecimal.ONE, 2, null);
        var created = checkout.createOrder(userId, new OrderCreateRequest(List.of(point), null, false, null, null, null,
                cart.getCart(userId).tongTamTinhThanhToan().add(BigDecimal.valueOf(210_000L))));
        var order = queries.getOrderDetail(userId, created.soDonHang());
        allocations.deleteAll(allocations.findForOrder(order.maDonHang()));
        allocations.flush();

        var legacy = queries.getOrderDetail(userId, created.soDonHang());
        assertThat(legacy.shipments().getFirst().phanBo()).isEmpty();
        assertThat(legacy.shipments().getFirst().soHopGiao()).isEqualTo(2);
    }

    @Test
    void allocationsKeepDifferentDesignsOfTheSameProductAndTheirQrCodes() {
        var a = design("Chúc An!");
        var b = design("Chúc Bình!");
        Long first = cart.addItem(userId, new CartItemAddRequest(productId, a.maThietKe(), 7)).maMucGioHang();
        Long second = cart.addItem(userId, new CartItemAddRequest(productId, b.maThietKe(), 3)).maMucGioHang();
        var points = List.of(
                new OrderShipmentRequest("Nguyễn An", "0901234567", "12 Lê Lợi", null, null,
                        "TP.HCM", BigDecimal.TEN, BigDecimal.ONE, 6, List.of(new ShipmentLineRequest(first, 6))),
                new OrderShipmentRequest("Trần Bình", "0901234568", "12 Lê Lợi", null, null,
                        "TP.HCM", BigDecimal.TEN, BigDecimal.ONE, 4,
                        List.of(new ShipmentLineRequest(second, 3), new ShipmentLineRequest(first, 1))));
        var created = checkout.createOrder(userId, new OrderCreateRequest(points, null, false, null, null, null,
                cart.getCart(userId).tongTamTinhThanhToan().add(BigDecimal.valueOf(450_000L))));
        var detail = queries.getOrderDetail(userId, created.soDonHang());
        var lineA = detail.items().stream().filter(l -> l.maThietKe().equals(a.maThietKe())).findFirst().orElseThrow();
        var lineB = detail.items().stream().filter(l -> l.maThietKe().equals(b.maThietKe())).findFirst().orElseThrow();

        assertThat(detail.shipments().getFirst().phanBo()).containsExactly(new ShipmentLineDetail(lineA.maDongDon(), 6));
        assertThat(detail.shipments().getLast().phanBo()).containsExactlyInAnyOrder(
                new ShipmentLineDetail(lineA.maDongDon(), 1), new ShipmentLineDetail(lineB.maDongDon(), 3));
        assertThat(lineA.qrLoiChuc().maQrDuyNhat()).isNotEqualTo(lineB.qrLoiChuc().maQrDuyNhat());
    }

    @Test
    void decorativeDesignKeepsItsOrderLineWithoutCreatingQr() {
        var design = design(" <b> </b> ");
        assertThat(design.maThietKe()).isNotNull();
        assertThat(design.maQrDuyNhat()).isNull();
        assertThat(design.urlQr()).isNull();
        assertThat(design.qrImageBase64()).isNull();
        add(design.maThietKe(), 1);
        var order = place(1);
        var line = queries.getOrderDetail(userId, order.soDonHang()).items().getFirst();
        assertThat(line.maThietKe()).isEqualTo(design.maThietKe());
        assertThat(line.qrLoiChuc()).isNull();
        assertThat(codes.findOriginalsByDesignIds(List.of(design.maThietKe()))).isEmpty();
    }

    @Test
    void reorderingAnOldEmptyGreetingDoesNotCopyItsCode() {
        var design = design("Chúc mừng!");
        var original = codes.findByMaDuyNhatIgnoreCase(design.maQrDuyNhat()).orElseThrow();
        original.setLoiChuc(null);
        codes.saveAndFlush(original);
        add(design.maThietKe(), 1);
        assertThat(image(place(1))).isNull();
        assertThat(original.getDonHang()).isNull();
    }

    @Test
    void disablingCategoryAfterAddingPreservesStockAndCart() {
        add(null, 1);
        var gift = products.findById(productId).orElseThrow();
        var before = gift.getTonKho();
        gift.getDanhMuc().setTrangThai(false);
        categories.saveAndFlush(gift.getDanhMuc());
        assertThat(products.decrementStockIfAvailable(productId, 1, false)).isZero();
        var error = assertThrows(AppException.class, () -> place(1));
        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.PRODUCT_UNAVAILABLE);
        assertThat(cart.getCart(userId).tongSoLuong()).isOne();
        assertThat(gift.getTonKho()).isEqualTo(before);
    }

    @Test
    void disablingCustomizationAfterAddingBlocksCheckoutAndKeepsCart() {
        add(design("Chúc mừng!").maThietKe(), 1);
        var gift = products.findById(productId).orElseThrow();
        gift.setChoPhepCaNhanHoa(false);
        products.saveAndFlush(gift);

        var error = assertThrows(AppException.class, () -> place(1));
        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.PRODUCT_NOT_CUSTOMIZABLE);
        assertThat(cart.getCart(userId).tongSoLuong()).isOne();
        assertThat(products.decrementStockIfAvailable(productId, 1, true)).isZero();
    }

    @Test
    void plainBoxesDoNotRequireCustomization() {
        var gift = products.findById(productId).orElseThrow();
        gift.setChoPhepCaNhanHoa(false);
        products.saveAndFlush(gift);
        add(null, 1);
        assertThat(image(place(1))).isNull();
    }

    @Test
    void oneHundredBoxesShareOneCodeForTheSameDesign() {
        var design = design("Chúc mừng sinh nhật!");
        add(design.maThietKe(), 100);
        var order = place(100);

        assertThat(codes.findByDonHang_MaDonHang(order.maDonHang())).hasSize(1);
        assertThat(image(order).maQrDuyNhat()).isEqualTo(design.maQrDuyNhat());
        assertThat(image(order).qrImageBase64()).isEqualTo(design.qrImageBase64());
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void cancellingEitherPaidOrderLeavesTheOtherGreetingAvailable(boolean cancelFirst) {
        var design = design("Chúc mừng sinh nhật!");
        add(design.maThietKe(), 1);
        var first = place(1);
        pay(first);
        var original = image(first);

        add(design.maThietKe(), 2);
        var second = place(2);
        var copy = image(second);
        assertThat(copy.maQrDuyNhat()).isNotEqualTo(original.maQrDuyNhat());
        assertThat(copy.urlQr()).endsWith("/greeting/" + copy.maQrDuyNhat());
        assertThat(copy.qrImageBase64()).isNotEqualTo(original.qrImageBase64());
        assertThat(image(first)).isEqualTo(original);
        var pending = codes.findByMaDuyNhatIgnoreCase(copy.maQrDuyNhat()).orElseThrow();
        assertThat(pending.getDaKichHoat()).isFalse();
        assertThat(pending.getNgayKichHoat()).isNull();
        assertThat(greetings.getGreeting(original.maQrDuyNhat()).daKichHoat()).isTrue();

        pay(second);
        var cancelled = cancelFirst ? first : second;
        var remaining = cancelFirst ? copy : original;
        cancellations.cancelOrder(userId, cancelled.soDonHang(), new OrderCancelRequest("Đặt nhầm số lượng"));
        var greeting = greetings.getGreeting(remaining.maQrDuyNhat());
        assertThat(greeting.loiChuc()).isEqualTo("Chúc mừng sinh nhật!");
        assertThat(greeting.tenNguoiNhan()).isEqualTo("Bình");
        var inactive = cancelFirst ? original : copy;
        assertThrows(AppException.class, () -> greetings.getGreeting(inactive.maQrDuyNhat()));
    }

    @Test
    void reorderingAfterCancellationCreatesOnlyOneNewCodeEachTime() {
        var design = design("Chúc mừng sinh nhật!");
        add(design.maThietKe(), 1);
        var first = place(1);
        cancellations.cancelOrder(userId, first.soDonHang(), new OrderCancelRequest("Đặt lại sau"));
        add(design.maThietKe(), 1);
        var second = place(1);
        add(design.maThietKe(), 1);
        var third = place(1);

        assertThat(image(first).maQrDuyNhat()).isEqualTo(design.maQrDuyNhat());
        assertThat(List.of(image(first), image(second), image(third)))
                .extracting(GreetingQrDto::maQrDuyNhat).doesNotHaveDuplicates();
        for (var order : List.of(first, second, third)) {
            assertThat(codes.findByDonHang_MaDonHang(order.maDonHang())).hasSize(1);
        }
    }

    @Test
    void differentDesignsAndPlainBoxesKeepTheirOwnOrderLines() {
        var first = design("Lời chúc thứ nhất");
        var second = design("Lời chúc thứ hai");
        add(first.maThietKe(), 1);
        add(second.maThietKe(), 2);
        add(null, 1);
        var order = place(4);
        var items = queries.getOrderDetail(userId, order.soDonHang()).items();

        assertThat(codes.findByDonHang_MaDonHang(order.maDonHang())).hasSize(2);
        assertThat(items).hasSize(3).allSatisfy(line -> {
            if (line.maThietKe() == null) {
                assertThat(line.qrLoiChuc()).isNull();
            } else {
                var expected = first.maThietKe().equals(line.maThietKe()) ? first : second;
                assertThat(line.qrLoiChuc().maQrDuyNhat()).isEqualTo(expected.maQrDuyNhat());
            }
        });
    }

    private DesignCreateResponse design(String message) {
        return designs.createDesign(new DesignCreateRequest(productId, templateId, "Thiệp hoa",
                JsonNodeFactory.instance.objectNode(), null, null, null, false,
                "An", "Bình", message, null, null), userId);
    }

    private void add(Long designId, int quantity) {
        cart.addItem(userId, new CartItemAddRequest(productId, designId, quantity));
    }

    private OrderCreateResponse place(int quantity) {
        var shipment = new OrderShipmentRequest("Bình", "0901234567", "12 Lê Lợi", null, null,
                "TP.HCM", new BigDecimal("10.77"), new BigDecimal("106.70"), quantity, null);
        return checkout.createOrder(userId, new OrderCreateRequest(List.of(shipment), null, false, null, null, null,
                cart.getCart(userId).tongTamTinhThanhToan().add(BigDecimal.valueOf(54_800L + 5_000L * (quantity - 1)))));
    }

    private GreetingQrDto image(OrderCreateResponse order) {
        return queries.getOrderDetail(userId, order.soDonHang()).items().getFirst().qrLoiChuc();
    }

    private void pay(OrderCreateResponse order) {
        var payment = new ThanhToan();
        payment.setDonHang(orders.findById(order.maDonHang()).orElseThrow());
        payment.setMaGiaoDich("PAY-" + order.soDonHang());
        payment.setSoTien(order.tongThanhToan());
        payments.save(payment);
        var webhook = new PayOsWebhookRequest(order.soDonHang(), payment.getMaGiaoDich(),
                order.tongThanhToan(), "PAID", "test");
        when(gateway.verifyWebhookSignature(webhook)).thenReturn(true);
        paymentService.handlePayOsWebhook(webhook, "127.0.0.1");
    }
}
