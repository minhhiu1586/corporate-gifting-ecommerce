package vn.quatangviet.backend.repository.order;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.test.context.ActiveProfiles;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.TrangThaiDon;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;

@ActiveProfiles("test")
@DataJpaTest(showSql = false)
class DonHangRepositoryTest {

    @Autowired private DonHangRepository orders;
    @Autowired private TestEntityManager entityManager;

    @Test
    void countCancelledOrders_usesCancellationTimeAndOwner() {
        LocalDateTime now = LocalDateTime.of(2026, 12, 28, 10, 0);
        NguoiDung customer = saveCustomer("an@example.com");
        NguoiDung other = saveCustomer("binh@example.com");

        saveCancelledOrder(customer, "DH01", now.minusHours(2));
        saveCancelledOrder(customer, "DH02", now.minusHours(24));
        saveCancelledOrder(customer, "DH03", now.minusHours(25));
        saveCancelledOrder(customer, "DH04", null);
        saveCancelledOrder(other, "DH05", now.minusHours(1));
        saveCancelledOrder(customer, "DH06", now.minusHours(1)).setHuyTuDong(true);

        long count = orders.countCustomerCancellations(customer.getMaNguoiDung(), now.minusHours(24));

        assertEquals(1, count);
    }

    private NguoiDung saveCustomer(String email) {
        NguoiDung user = new NguoiDung();
        user.setEmail(email);
        user.setHoTen("Khách hàng");
        user.setMatKhauBam("test");
        return entityManager.persist(user);
    }

    private DonHang saveCancelledOrder(NguoiDung user, String code, LocalDateTime cancelledAt) {
        DonHang order = new DonHang();
        order.setNguoiDung(user);
        order.setSoDonHang(code);
        order.setNgayTao(LocalDateTime.of(2026, 12, 20, 10, 0));
        order.setTrangThai(TrangThaiDon.CANCELLED);
        order.setThoiDiemHuy(cancelledAt);
        return orders.save(order);
    }
}
