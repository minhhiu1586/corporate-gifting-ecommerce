package vn.quatangviet.backend.service.design;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.design.GreetingQrDto;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;

import java.util.HashMap;
import java.util.Map;
import java.util.Set;

@Service
public class GreetingQrService {

    private final MaQrLoiChucRepository qrCodes;
    private final QrCodeGenerator generator;
    private final String greetingUrl;

    public GreetingQrService(MaQrLoiChucRepository qrCodes, QrCodeGenerator generator,
                             @Value("${app.frontend.base-url:http://localhost:3000}") String frontendBaseUrl) {
        this.qrCodes = qrCodes;
        this.generator = generator;
        this.greetingUrl = frontendBaseUrl.replaceAll("/+$", "") + "/greeting/";
    }

    public GreetingQrDto createForDesign(MaQrLoiChuc qr) {
        qr.setMaDuyNhat(nextCode());
        qrCodes.save(qr);
        return render(qr);
    }

    public void assignToOrder(DonHang order, Set<Long> designIds) {
        if (designIds.isEmpty()) {
            return;
        }
        for (var original : qrCodes.findOriginalsByDesignIds(designIds)) {
            if (!StringUtils.hasText(original.getLoiChuc()) && !VideoLink.isValid(original.getDuongDanVideo())) {
                continue;
            }
            var qr = original.getDonHang() == null ? original : copyGreeting(original);
            qr.setDonHang(order);
            qrCodes.save(qr);
        }
    }

    public Map<Long, GreetingQrDto> imagesByDesign(Long orderId) {
        var images = new HashMap<Long, GreetingQrDto>();
        for (var qr : qrCodes.findByDonHang_MaDonHang(orderId)) {
            images.put(qr.getThietKeCaNhan().getMaThietKe(), render(qr));
        }
        return images;
    }

    public void deactivateForOrder(Long orderId) {
        var codes = qrCodes.findByDonHang_MaDonHang(orderId);
        codes.forEach(qr -> qr.setDaKichHoat(false));
        qrCodes.saveAll(codes);
    }

    private MaQrLoiChuc copyGreeting(MaQrLoiChuc original) {
        var qr = new MaQrLoiChuc();
        qr.setMaDuyNhat(nextCode());
        qr.setThietKeCaNhan(original.getThietKeCaNhan());
        qr.setTenNguoiGui(original.getTenNguoiGui());
        qr.setTenNguoiNhan(original.getTenNguoiNhan());
        qr.setLoiChuc(original.getLoiChuc());
        qr.setDuongDanVideo(original.getDuongDanVideo());
        qr.setNhacNenUrl(original.getNhacNenUrl());
        return qr;
    }

    private String nextCode() {
        for (int attempt = 0; attempt < 5; attempt++) {
            String code = generator.generateUniqueCode();
            if (!qrCodes.existsByMaDuyNhatIgnoreCase(code)) {
                return code;
            }
        }
        throw new AppException(ErrorCode.INTERNAL_SERVER_ERROR);
    }

    private GreetingQrDto render(MaQrLoiChuc qr) {
        String url = greetingUrl + qr.getMaDuyNhat();
        return new GreetingQrDto(qr.getMaDuyNhat(), url, generator.toBase64PngDataUri(url));
    }
}
