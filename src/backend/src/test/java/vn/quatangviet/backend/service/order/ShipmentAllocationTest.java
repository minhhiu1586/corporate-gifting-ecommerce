package vn.quatangviet.backend.service.order;

import org.junit.jupiter.api.Test;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.checkout.DraftShipment;
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.dto.order.ShipmentLineRequest;
import vn.quatangviet.backend.model.entity.MucGioHang;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ShipmentAllocationTest {

    private final List<MucGioHang> cart = List.of(item(10, 7), item(20, 3));

    @Test
    void oneDestinationReceivesEveryLine() {
        var result = ShipmentAllocation.forOrder(cart, List.of(point(10)));
        assertThat(result.getFirst().lines()).containsExactly(line(10, 7), line(20, 3));
    }

    @Test
    void ambiguousSplitCannotRelyOnTotals() {
        reject(point(6), point(4), "shipments[0].phanBo");
    }

    @Test
    void everyPointNeedsLinesEvenIfFirstIsComplete() {
        reject(point(6, line(10, 6)), point(4), "shipments[1].phanBo");
    }

    @Test
    void cannotAllocateAnotherCartLine() {
        reject(point(6, line(99, 6)), point(4), "shipments[0].phanBo[0].maMucGioHang");
    }

    @Test
    void duplicateLineAtOnePointIsRejected() {
        reject(point(6, line(10, 3), line(10, 3)), point(4), "shipments[0].phanBo[1].maMucGioHang");
    }

    @Test
    void correctTotalCannotHideExcessOnOneLine() {
        reject(point(6, line(10, 6)), point(4, line(10, 2), line(20, 2)), "shipments[1].phanBo[0].soLuong");
    }

    @Test
    void lineTotalsCannotHideWrongDestinationQuantities() {
        reject(point(6, line(10, 7)), point(4, line(20, 3)), "shipments[0].phanBo");
    }

    @Test
    void explicitLinesAreCheckedEvenForOneDestination() {
        var error = assertThrows(AppException.class,
                () -> ShipmentAllocation.forOrder(cart, List.of(point(10, line(10, 7)))));
        assertThat(error.getFields()).containsKey("shipments[0].phanBo");
    }

    @Test
    void draftDetectsDifferentLinesEvenWithSameTotal() {
        var saved = List.of(draft(6, line(10, 6)), draft(4, line(10, 1), line(20, 3)));
        assertThat(ShipmentAllocation.needsReview(cart, saved)).isFalse();
        assertThat(ShipmentAllocation.needsReview(List.of(item(10, 6), item(20, 4)), saved)).isTrue();
        assertThat(ShipmentAllocation.needsReview(List.of(item(10, 7), item(30, 3)), saved)).isTrue();
        assertThat(ShipmentAllocation.needsReview(cart, List.of(draft(6), draft(4)))).isTrue();
    }

    private void reject(OrderShipmentRequest first, OrderShipmentRequest second, String field) {
        var error = assertThrows(AppException.class, () -> ShipmentAllocation.forOrder(cart, List.of(first, second)));
        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.INVALID_SHIPMENT_ALLOCATION);
        assertThat(error.getFields()).containsKey(field);
    }

    private MucGioHang item(long id, int quantity) {
        var item = new MucGioHang();
        item.setMaMucGioHang(id);
        item.setSoLuong(quantity);
        return item;
    }

    private ShipmentLineRequest line(long id, int quantity) {
        return new ShipmentLineRequest(id, quantity);
    }

    private OrderShipmentRequest point(int boxes, ShipmentLineRequest... lines) {
        return new OrderShipmentRequest("Anh An", "0901234567", "12 Lê Lợi", null, null, "TP.HCM",
                BigDecimal.TEN, BigDecimal.ONE, boxes, List.of(lines));
    }

    private DraftShipment draft(int boxes, ShipmentLineRequest... lines) {
        return new DraftShipment("An", null, null, null, null, null, null, null, null, null,
                BigDecimal.valueOf(boxes), List.of(lines));
    }
}
