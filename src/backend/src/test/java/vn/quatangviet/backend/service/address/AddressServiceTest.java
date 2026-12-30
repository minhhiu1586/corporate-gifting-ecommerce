package vn.quatangviet.backend.service.address;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.address.AddressRequest;
import vn.quatangviet.backend.model.dto.address.AddressResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.service.design.MediaUploadService;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.payment.PaymentGateway;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static vn.quatangviet.backend.support.DatabaseAssertions.assertCheckViolation;

@SpringBootTest
@ActiveProfiles("test")
@MockitoBean(types = {PaymentGateway.class, BrevoEmailService.class, MediaUploadService.class})
class AddressServiceTest {

    @Autowired private AddressService addresses;
    @Autowired private NguoiDungRepository users;
    @Autowired private JdbcTemplate sql;

    @Test
    void databaseRejectsInvalidAddressValues() {
        Long owner = customer();
        addresses.create(owner, request("Nhà"));
        String update = "update dia_chi_giao_hang set vi_do=?, kinh_do=?, mac_dinh=? where ma_nguoi_dung=?";
        assertThat(sql.update(update, -90, 180, true, owner)).isOne();
        assertCheckViolation("chk_dia_chi_vi_do", () -> sql.update(update, 91, 180, true, owner));
        assertCheckViolation("chk_dia_chi_kinh_do", () -> sql.update(update, 90, -181, true, owner));
        assertCheckViolation("chk_dia_chi_mac_dinh", () -> sql.update(update, 90, -180, false, owner));
        assertThat(sql.update(update, 90, -180, null, owner)).isOne();
    }

    @Test
    void changesDefaultAndPromotesNewestRemainingAddress() {
        Long owner = customer();
        var first = addresses.create(owner, request("Nhà"));
        var second = addresses.create(owner, request("Công ty"));
        var third = addresses.create(owner, request("Khác"));
        assertThat(first.macDinh()).isTrue();
        assertThat(first.tenPhuongXa()).isEqualTo("Phường Ba Đình");
        assertThat(second.macDinh()).isFalse();

        addresses.setDefault(owner, second.maDiaChi());
        addresses.setDefault(owner, second.maDiaChi());
        assertThat(addresses.update(owner, second.maDiaChi(), request("Văn phòng")).macDinh()).isTrue();
        assertThat(addresses.list(owner)).extracting(AddressResponse::tenDiaChi)
                .containsExactly("Văn phòng", "Khác", "Nhà");

        addresses.delete(owner, second.maDiaChi());
        assertThat(addresses.list(owner)).filteredOn(AddressResponse::macDinh).singleElement()
                .extracting(AddressResponse::maDiaChi).isEqualTo(third.maDiaChi());
        addresses.delete(owner, first.maDiaChi());
        assertThat(addresses.list(owner).getFirst().macDinh()).isTrue();
        addresses.delete(owner, third.maDiaChi());
        assertThat(addresses.list(owner)).isEmpty();
        assertThat(addresses.create(owner, request("Nhà mới")).macDinh()).isTrue();
    }

    @Test
    void hidesOtherCustomersAddresses() {
        Long owner = customer();
        Long other = customer();
        var address = addresses.create(owner, request("Nhà"));
        Long id = address.maDiaChi();
        assertThat(addresses.list(other)).isEmpty();
        var update = assertThrows(AppException.class, () -> addresses.update(other, id, request("Khác")));
        var change = assertThrows(AppException.class, () -> addresses.setDefault(other, id));
        var delete = assertThrows(AppException.class, () -> addresses.delete(other, id));
        assertThat(List.of(update.getErrorCode(), change.getErrorCode(), delete.getErrorCode()))
                .containsOnly(ErrorCode.ADDRESS_NOT_FOUND);
        assertThat(addresses.list(owner)).containsExactly(address);
    }

    @Test
    void simultaneousFirstSavesProduceOneDefault() throws Exception {
        Long owner = customer();
        var start = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> saveTogether(owner, "Nhà", start));
            var second = pool.submit(() -> saveTogether(owner, "Công ty", start));
            first.get(15, TimeUnit.SECONDS);
            second.get(15, TimeUnit.SECONDS);
        }
        assertThat(addresses.list(owner)).extracting(AddressResponse::macDinh).containsExactly(true, false);
    }

    private AddressResponse saveTogether(Long owner, String label, CyclicBarrier start) throws Exception {
        start.await(5, TimeUnit.SECONDS);
        return addresses.create(owner, request(label));
    }

    private Long customer() {
        var user = new NguoiDung();
        user.setEmail(UUID.randomUUID() + "@example.com");
        user.setHoTen("Nguyễn An");
        user.setMatKhauBam("test");
        return users.save(user).getMaNguoiDung();
    }

    private AddressRequest request(String label) {
        return new AddressRequest(label, "Nguyễn An", "0901234567", "12 Hùng Vương",
                "01", "00004", new BigDecimal("21.035"), new BigDecimal("105.834"));
    }
}
