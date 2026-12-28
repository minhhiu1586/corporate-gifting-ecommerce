package vn.quatangviet.backend.service.payment;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.DonHang;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.anything;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServiceUnavailable;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class PayOsVietQrGatewayTest {

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

    @Test
    void missingCredentials_doesNotCallPayOs() {
        assertUnavailable(gateway(""));
    }

    @Test
    void rejectedPayment_doesNotReturnLocalQr() {
        server.expect(anything()).andRespond(withSuccess("{\"code\":\"01\"}", MediaType.APPLICATION_JSON));
        assertUnavailable(gateway("test"));
    }

    @Test
    void incompleteResponse_doesNotReturnLocalQr() {
        server.expect(anything()).andRespond(withSuccess("{\"code\":\"00\",\"data\":{}}", MediaType.APPLICATION_JSON));
        assertUnavailable(gateway("test"));
    }

    @Test
    void providerUnavailable_returnsServiceError() {
        server.expect(anything()).andRespond(withServiceUnavailable());
        assertUnavailable(gateway("test"));
    }

    @Test
    void successfulPayment_returnsProviderQr() {
        server.expect(anything()).andRespond(withSuccess("""
                {"code":"00","data":{"checkoutUrl":"https://example.com/link","qrCode":"provider-qr"}}
                """, MediaType.APPLICATION_JSON));

        var result = gateway("test").createPayment(order());

        assertEquals("provider-qr", result.qrCode());
        assertEquals("https://example.com/link", result.checkoutUrl());
        server.verify();
    }

    private PayOsVietQrGateway gateway(String key) {
        return new PayOsVietQrGateway(new HmacSignatureService(), "test", key, "test",
                "https://example.com/success", "https://example.com/cancel", builder);
    }

    private DonHang order() {
        DonHang order = new DonHang();
        order.setSoDonHang("DH01");
        order.setTongThanhToan(BigDecimal.valueOf(100000));
        return order;
    }

    private void assertUnavailable(PayOsVietQrGateway gateway) {
        AppException ex = assertThrows(AppException.class, () -> gateway.createPayment(order()));
        assertEquals(ErrorCode.PAYMENT_UNAVAILABLE, ex.getErrorCode());
        server.verify();
    }
}
