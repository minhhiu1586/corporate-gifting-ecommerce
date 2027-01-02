package vn.quatangviet.backend.service.marketing;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

class ShopEmailTest {
    @Test
    void rendersVietnameseDatesAndEscapesCustomerInput() {
        var day = LocalDate.of(2027, 1, 2);
        assertThat(ShopEmail.event("An & Bình", "<b>Tết</b>", day, 0))
                .contains("Hôm nay", "02/01/2027", "An &amp; Bình", "&lt;b&gt;Tết", "https://quatangviet.tech/account/events")
                .doesNotContain("0 ngày", "localhost", "<b>Tết");
        assertThat(ShopEmail.event("An", "Tết", day, 1)).contains("Ngày mai");
        assertThat(ShopEmail.event("An", "Tết", day, 3)).contains("Còn 3 ngày");
    }

    @Test
    void escapesInvoiceFieldsAndPreservesDocumentReference() {
        assertThat(ShopEmail.invoice("<An>", "QTV-123")).contains("&lt;An&gt;", "QTV-123", "PDF").doesNotContain("<An>");
    }
}
