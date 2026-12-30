package vn.quatangviet.backend.service.payment;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.anything;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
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

    @ParameterizedTest
    @ValueSource(strings = {"233625.90", "0", "-1", "9223372036854775808"})
    void invalidAmount_doesNotCallPayOs(String amount) {
        var order = order();
        order.setTongThanhToan(new BigDecimal(amount));
        var gateway = gateway("test");

        var error = assertThrows(AppException.class, () -> gateway.createPayment(order, 70000000000001L));

        assertEquals(ErrorCode.ORDER_NOT_PAYABLE, error.getErrorCode());
        server.verify();
    }

    @ParameterizedTest
    @ValueSource(longs = {233626L, 3000000000L})
    void successfulPayment_sendsExactAmountAndReturnsProviderQr(long amount) {
        var order = order();
        order.setTongThanhToan(BigDecimal.valueOf(amount).setScale(2));
        order.setNgayTao(LocalDateTime.now().minusMinutes(10));
        long deadline = order.getNgayTao().plusMinutes(15).atZone(ZoneId.systemDefault()).toEpochSecond();
        server.expect(anything()).andExpect(jsonPath("$.orderCode").value(70000000000001L))
                .andExpect(jsonPath("$.amount").value(amount))
                .andExpect(jsonPath("$.expiredAt").value(deadline)).andRespond(withSuccess("""
                {"code":"00","data":{"checkoutUrl":"https://example.com/link","qrCode":"provider-qr"}}
                """, MediaType.APPLICATION_JSON));

        var result = gateway("test").createPayment(order, 70000000000001L);

        assertEquals("provider-qr", result.qrCode());
        assertEquals("https://example.com/link", result.checkoutUrl());
        server.verify();
    }

    @ParameterizedTest
    @CsvSource({"100000,true,PAID", "99999,true,UNCONFIRMED", "100000,false,UNCONFIRMED"})
    void reconcilesOnlyMatchingReceipts(int received, boolean signed, PaymentLinkState expected) {
        var payment = new ThanhToan();
        payment.setMaGiaoDich("123");
        payment.setSoTien(new BigDecimal("100000"));
        var response = new ObjectMapper().createObjectNode().put("code", "00");
        var data = response.putObject("data").put("orderCode", 123).put("status", "PAID")
                .put("amount", 100000).put("amountPaid", 100000).put("amountRemaining", 0);
        data.putArray("transactions").addObject().put("reference", "ref1").put("amount", received);
        var gateway = gateway("test");
        String signature = new HmacSignatureService().sign(gateway.buildPayOsV2CanonicalPayload(data), "test");
        response.put("signature", signed ? signature : "invalid");
        server.expect(requestTo("https://api-merchant.payos.vn/v2/payment-requests/123"))
                .andRespond(withSuccess(response.toString(), MediaType.APPLICATION_JSON));
        assertEquals(expected, gateway.linkState(payment));
        server.verify();
    }

    @ParameterizedTest
    @CsvSource({
            "EXPIRED,   123, 0,      true,  CLOSED_UNPAID",
            "CANCELLED, 123, 0,      true,  CLOSED_UNPAID",
            "PAID,      123, 100000, true,  UNCONFIRMED",
            "PENDING,   123, 0,      true,  OPEN",
            "PENDING,   123, 0,      false, UNCONFIRMED",
            "PENDING,   123, 1000,   true,  UNCONFIRMED",
            "EXPIRED,   123, 1000,   true,  UNCONFIRMED",
            "EXPIRED,   124, 0,      true,  UNCONFIRMED",
            "EXPIRED,   123, 0,      false, UNCONFIRMED"
    })
    void onlyTrustedUnpaidLinksAllowReuseOrReplacement(String status, int code, int paid,
                                                        boolean signed, PaymentLinkState expected) {
        var payment = new ThanhToan();
        payment.setMaGiaoDich("123");
        payment.setSoTien(new BigDecimal("100000"));
        var response = new ObjectMapper().createObjectNode().put("code", "00");
        var data = response.putObject("data").put("orderCode", code).put("status", status)
                .put("amount", 100000).put("amountPaid", paid);
        data.putArray("transactions");
        var gateway = gateway("test");
        String signature = new HmacSignatureService().sign(gateway.buildPayOsV2CanonicalPayload(data), "test");
        response.put("signature", signed ? signature : "invalid");
        server.expect(requestTo("https://api-merchant.payos.vn/v2/payment-requests/123"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess(response.toString(), MediaType.APPLICATION_JSON));

        assertEquals(expected, gateway.linkState(payment));
        server.verify();
    }

    @Test
    void unavailableLookupDoesNotAuthorizeReplacement() {
        var payment = new ThanhToan();
        payment.setMaGiaoDich("123");
        server.expect(anything()).andRespond(withServiceUnavailable());
        assertEquals(PaymentLinkState.UNCONFIRMED, gateway("test").linkState(payment));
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
        AppException ex = assertThrows(AppException.class, () -> gateway.createPayment(order(), 70000000000001L));
        assertEquals(ErrorCode.PAYMENT_UNAVAILABLE, ex.getErrorCode());
        server.verify();
    }
}
