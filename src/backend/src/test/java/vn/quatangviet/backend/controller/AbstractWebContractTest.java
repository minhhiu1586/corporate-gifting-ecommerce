package vn.quatangviet.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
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

@SpringBootTest(properties = "spring.autoconfigure.exclude="
    + "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration")
@AutoConfigureMockMvc
public abstract class AbstractWebContractTest {

    @Autowired
    protected MockMvc mvc;

    @MockitoBean
    protected NguoiDungRepository users;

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
}
