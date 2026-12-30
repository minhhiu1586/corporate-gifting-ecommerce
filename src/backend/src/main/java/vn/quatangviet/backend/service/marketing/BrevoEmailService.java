package vn.quatangviet.backend.service.marketing;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.HtmlUtils;

import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class BrevoEmailService {

    private static final Logger log = LoggerFactory.getLogger(BrevoEmailService.class);
    private static final String BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

    private final String apiKey;
    private final String senderEmail;
    private final String senderName;
    private final RestClient restClient;

    public BrevoEmailService(
            @Value("${app.brevo.api-key:}") String apiKey,
            @Value("${app.brevo.sender-email:}") String senderEmail,
            @Value("${app.brevo.sender-name:Quà Tặng Việt}") String senderName) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.senderEmail = senderEmail == null ? "" : senderEmail.trim();
        this.senderName = senderName == null ? "Quà Tặng Việt" : senderName.trim();
        var requests = new SimpleClientHttpRequestFactory();
        requests.setConnectTimeout(3000);
        requests.setReadTimeout(5000);
        this.restClient = RestClient.builder().requestFactory(requests).build();
    }

    public boolean sendHtmlEmail(String toEmail, String toName, String subject, String htmlContent) {
        return sendEmail(toEmail, toName, subject, htmlContent, null, null);
    }

    public boolean sendInvoiceEmail(
            String toEmail,
            String toName,
            String orderCode,
            byte[] pdfBytes) {
        String subject = "Hóa đơn thanh toán đơn hàng " + orderCode + " - Quà Tặng Việt";
        String html = "<p>Xin chào <b>" + HtmlUtils.htmlEscape(safeName(toName)) + "</b>,</p>"
                + "<p>Đơn hàng <b>" + HtmlUtils.htmlEscape(orderCode) + "</b> của bạn đã được thanh toán thành công.</p>"
                + "<p>Hóa đơn PDF chi tiết được đính kèm trong email này.</p>"
                + "<p>Trân trọng,<br/>Đội ngũ Quà Tặng Việt</p>";
        return sendEmail(toEmail, toName, subject, html, "invoice-" + orderCode + ".pdf", pdfBytes);
    }

    private boolean sendEmail(
            String toEmail,
            String toName,
            String subject,
            String htmlContent,
            String attachmentName,
            byte[] attachmentBytes) {
        if (toEmail == null || toEmail.isBlank()) {
            return false;
        }
        if (apiKey.isBlank() || senderEmail.isBlank()) {
            log.warn("Chưa cấu hình đầy đủ dịch vụ Brevo");
            return false;
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sender", Map.of("email", senderEmail, "name", senderName));
        payload.put("to", List.of(Map.of("email", toEmail, "name", safeName(toName))));
        payload.put("subject", subject);
        payload.put("htmlContent", htmlContent);

        if (attachmentName != null && attachmentBytes != null && attachmentBytes.length > 0) {
            payload.put("attachment", List.of(Map.of(
                    "name", attachmentName,
                    "content", Base64.getEncoder().encodeToString(attachmentBytes)
            )));
        }

        try {
            restClient.post()
                    .uri(BREVO_API_URL)
                    .header("api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();
            return true;
        } catch (Exception ex) {
            log.warn("Không thể gửi email Brevo ({})", ex.getClass().getSimpleName());
            return false;
        }
    }

    private String safeName(String name) {
        return (name == null || name.isBlank()) ? "Quý khách" : name.trim();
    }
}
