package vn.quatangviet.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import vn.quatangviet.backend.repository.analytics.NhatKyHanhViRepository;
import vn.quatangviet.backend.repository.address.DiaChiGiaoHangRepository;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.auth.NhatKyAnToanRepository;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.repository.catalog.DanhMucRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.LuotQuetQrRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.design.MauThiepRepository;
import vn.quatangviet.backend.repository.design.ThietKeCaNhanRepository;
import vn.quatangviet.backend.repository.marketing.SuKienDaLuuRepository;
import vn.quatangviet.backend.repository.order.BanNhapDatHangRepository;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.PhanBoGiaoHangRepository;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.repository.premium.GiaoDichPremiumRepository;
import vn.quatangviet.backend.repository.review.DanhGiaHopQuaRepository;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.payment.PaymentGateway;

@ActiveProfiles("test")
@MockitoBean(types = {vn.quatangviet.backend.security.AccountAccess.class, PaymentGateway.class, BrevoEmailService.class, MediaUploadService.class})
@SpringBootTest(properties = "spring.autoconfigure.exclude="
    + "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration")
@AutoConfigureMockMvc
public abstract class AbstractWebContractTest {

    @Autowired
    protected MockMvc mvc;

    @MockitoBean
    protected NhatKyHanhViRepository behaviorEvents;

    @MockitoBean
    protected vn.quatangviet.backend.repository.dashboard.DashboardRepository dashboardData;

    @MockitoBean
    protected NguoiDungRepository users;

    @MockitoBean
    protected DiaChiGiaoHangRepository addresses;

    @MockitoBean
    protected NhatKyAnToanRepository auditLogs;

    @MockitoBean
    protected DanhMucRepository categories;

    @MockitoBean
    protected HopQuaRepository products;

    @MockitoBean
    protected ChietKhauSoLuongRepository discounts;

    @MockitoBean
    protected ChienDichMuaRepository campaigns;

    @MockitoBean
    protected MaGiamGiaRepository vouchers;

    @MockitoBean
    protected MauThiepRepository templates;

    @MockitoBean
    protected ThietKeCaNhanRepository designs;

    @MockitoBean
    protected MaQrLoiChucRepository qrCodes;

    @MockitoBean
    protected LuotQuetQrRepository qrScans;

    @MockitoBean
    protected MucGioHangRepository cartItems;

    @MockitoBean
    protected BanNhapDatHangRepository drafts;

    @MockitoBean
    protected DonHangRepository orders;

    @MockitoBean
    protected ChiTietDonRepository orderItems;

    @MockitoBean
    protected DiemGiaoHangRepository shipments;

    @MockitoBean
    protected PhanBoGiaoHangRepository allocations;

    @MockitoBean
    protected ThanhToanRepository payments;

    @MockitoBean
    protected GiaoDichPremiumRepository premiumPayments;

    @MockitoBean
    protected SuKienDaLuuRepository savedEvents;

    @MockitoBean
    protected DanhGiaHopQuaRepository reviews;

    @MockitoBean
    protected vn.quatangviet.backend.repository.review.AnhDanhGiaRepository reviewPhotos;
}
