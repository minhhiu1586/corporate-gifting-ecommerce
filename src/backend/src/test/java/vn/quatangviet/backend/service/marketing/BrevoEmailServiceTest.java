package vn.quatangviet.backend.service.marketing;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;

class BrevoEmailServiceTest {

    @Test
    void missingApiKey_doesNotReportSuccess() {
        var email = new BrevoEmailService("", "shop@example.com", "Quà Tặng Việt");
        assertFalse(email.sendHtmlEmail("an@example.com", "An", "Nhắc lịch", "Ngày mai"));
    }
}
