package vn.quatangviet.backend.service.design;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.design.DesignCreateRequest;
import vn.quatangviet.backend.model.dto.design.DesignCreateResponse;
import vn.quatangviet.backend.model.dto.design.DesignSummaryResponse;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.model.entity.MauThiep;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.design.MauThiepRepository;
import vn.quatangviet.backend.repository.design.ThietKeCaNhanRepository;

import java.math.BigDecimal;
import java.util.List;

@Service
public class DesignService {

    private final ThietKeCaNhanRepository designs;
    private final MaQrLoiChucRepository qrCodes;
    private final HopQuaRepository products;
    private final MauThiepRepository templates;
    private final NguoiDungRepository users;
    private final QrCodeGenerator qrGenerator;
    private final HtmlSanitizer sanitizer;
    private final ObjectMapper objectMapper;
    private final String frontendBaseUrl;

    public DesignService(
            ThietKeCaNhanRepository designs,
            MaQrLoiChucRepository qrCodes,
            HopQuaRepository products,
            MauThiepRepository templates,
            NguoiDungRepository users,
            QrCodeGenerator qrGenerator,
            HtmlSanitizer sanitizer,
            ObjectMapper objectMapper,
            @Value("${app.frontend.base-url:http://localhost:3000}") String frontendBaseUrl) {
        this.designs = designs;
        this.qrCodes = qrCodes;
        this.products = products;
        this.templates = templates;
        this.users = users;
        this.qrGenerator = qrGenerator;
        this.sanitizer = sanitizer;
        this.objectMapper = objectMapper;
        this.frontendBaseUrl = frontendBaseUrl.replaceAll("/+$", "");
    }

    @Transactional
    public DesignCreateResponse createDesign(DesignCreateRequest request, Long userId) {
        NguoiDung user = users.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        HopQua product = products.findById(request.maHopQua())
                .filter(p -> "ACTIVE".equalsIgnoreCase(p.getTrangThai()))
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
        if (!Boolean.TRUE.equals(product.getChoPhepCaNhanHoa())) {
            throw new AppException(ErrorCode.PRODUCT_NOT_CUSTOMIZABLE);
        }

        MauThiep template = templates.findById(request.maMauThiep())
                .filter(t -> Boolean.TRUE.equals(t.getTrangThai()))
                .orElseThrow(() -> new AppException(ErrorCode.TEMPLATE_NOT_FOUND));

        boolean usePremium = Boolean.TRUE.equals(request.dungGoiPremium())
                || Boolean.TRUE.equals(template.getGoiPremium());
        BigDecimal premiumFee = usePremium && template.getPhuPhiPremium() != null
                ? template.getPhuPhiPremium()
                : BigDecimal.ZERO;

        ThietKeCaNhan design = new ThietKeCaNhan();
        design.setNguoiDung(user);
        design.setHopQua(product);
        design.setMauThiep(template);
        design.setTenThietKe(sanitizer.clean(request.tenThietKe()));
        design.setDuLieuCanvas(serializeCanvas(request.duLieuCanvas()));
        design.setUrlLogo(trimToNull(request.urlLogo()));
        design.setUrlChuKy(trimToNull(request.urlChuKy()));
        design.setAnhXemTruocUrl(trimToNull(request.anhXemTruocUrl()));
        design.setDungGoiPremium(usePremium);
        design.setPhuPhiPremium(premiumFee);

        ThietKeCaNhan savedDesign = designs.save(design);

        String uniqueCode = allocateUniqueCode();
        MaQrLoiChuc qr = new MaQrLoiChuc();
        qr.setThietKeCaNhan(savedDesign);
        qr.setMaDuyNhat(uniqueCode);
        qr.setTenNguoiGui(sanitizer.clean(request.tenNguoiGui()));
        qr.setTenNguoiNhan(sanitizer.clean(request.tenNguoiNhan()));
        qr.setLoiChuc(sanitizer.clean(request.loiChuc()));
        qr.setDuongDanVideo(trimToNull(request.duongDanVideo()));
        qr.setNhacNenUrl(trimToNull(request.nhacNenUrl()));
        qr.setDaKichHoat(false);
        qrCodes.save(qr);

        String qrUrl = frontendBaseUrl + "/greeting/" + uniqueCode;
        String qrImageBase64 = qrGenerator.toBase64PngDataUri(qrUrl);

        return new DesignCreateResponse(
                savedDesign.getMaThietKe(),
                premiumFee,
                uniqueCode,
                qrUrl,
                qrImageBase64
        );
    }

    @Transactional(readOnly = true)
    public List<DesignSummaryResponse> listUserDesigns(Long userId) {
        return designs.findByNguoiDung_MaNguoiDungOrderByNgayCapNhatDesc(userId)
                .stream()
                .map(d -> new DesignSummaryResponse(
                        d.getMaThietKe(),
                        d.getHopQua().getMaHopQua(),
                        d.getHopQua().getTenHopQua(),
                        d.getMauThiep().getMaMauThiep(),
                        d.getTenThietKe(),
                        d.getAnhXemTruocUrl(),
                        d.getDungGoiPremium(),
                        d.getPhuPhiPremium(),
                        d.getNgayCapNhat()))
                .toList();
    }

    private String allocateUniqueCode() {
        for (int attempt = 0; attempt < 5; attempt++) {
            String candidate = qrGenerator.generateUniqueCode();
            if (!qrCodes.existsByMaDuyNhatIgnoreCase(candidate)) {
                return candidate;
            }
        }
        return qrGenerator.generateUniqueCode();
    }

    private String serializeCanvas(JsonNode canvasNode) {
        if (canvasNode == null || canvasNode.isNull()) {
            throw new AppException(ErrorCode.INVALID_CANVAS_JSON);
        }
        try {
            return objectMapper.writeValueAsString(canvasNode);
        } catch (JsonProcessingException ex) {
            throw new AppException(ErrorCode.INVALID_CANVAS_JSON);
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
