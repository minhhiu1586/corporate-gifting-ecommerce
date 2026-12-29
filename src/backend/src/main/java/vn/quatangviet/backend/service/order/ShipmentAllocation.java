package vn.quatangviet.backend.service.order;

import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.checkout.DraftShipment;
import vn.quatangviet.backend.model.dto.order.OrderShipmentRequest;
import vn.quatangviet.backend.model.dto.order.ShipmentLineRequest;
import vn.quatangviet.backend.model.entity.MucGioHang;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

record ShipmentAllocation(int boxes, List<ShipmentLineRequest> lines) {

    static List<ShipmentAllocation> forOrder(List<MucGioHang> cart, List<OrderShipmentRequest> shipments) {
        var points = shipments.stream().map(s -> new ShipmentAllocation(s.soHopGiao(), s.phanBo())).toList();
        return resolve(cart, points);
    }

    static boolean needsReview(List<MucGioHang> cart, List<DraftShipment> shipments) {
        if (cart.isEmpty() || shipments.isEmpty() || shipments.stream().anyMatch(s -> s.soHopGiao() == null)) {
            return true;
        }
        var points = shipments.stream()
                .map(s -> new ShipmentAllocation(s.soHopGiao().intValueExact(), s.phanBo())).toList();
        try {
            resolve(cart, points);
            return false;
        } catch (AppException invalidAllocation) {
            return true;
        }
    }

    private static List<ShipmentAllocation> resolve(List<MucGioHang> cart, List<ShipmentAllocation> points) {
        long total = cart.stream().mapToLong(MucGioHang::getSoLuong).sum();
        long assigned = points.stream().mapToLong(ShipmentAllocation::boxes).sum();
        if (assigned != total) {
            String message = assigned < total
                    ? "Bạn còn " + (total - assigned) + " hộp chưa phân bổ"
                    : "Bạn đã phân bổ thừa " + (assigned - total) + " hộp";
            throw new AppException(ErrorCode.SHIPMENT_QTY_MISMATCH, message);
        }

        Map<Long, Integer> remaining = new HashMap<>();
        cart.forEach(item -> remaining.put(item.getMaMucGioHang(), item.getSoLuong()));
        var result = new ArrayList<ShipmentAllocation>();
        for (int i = 0; i < points.size(); i++) {
            var point = points.get(i);
            String field = "shipments[" + i + "].phanBo";
            var lines = point.resolveLines(cart, points.size(), field);
            point.checkLines(lines, remaining, field);
            result.add(new ShipmentAllocation(point.boxes, lines));
        }
        return result;
    }

    private List<ShipmentLineRequest> resolveLines(List<MucGioHang> cart, int pointCount, String field) {
        if (lines != null && !lines.isEmpty()) {
            return lines;
        }
        if (pointCount == 1) {
            return cart.stream().map(item -> new ShipmentLineRequest(item.getMaMucGioHang(), item.getSoLuong())).toList();
        }
        if (cart.size() == 1) {
            return List.of(new ShipmentLineRequest(cart.getFirst().getMaMucGioHang(), boxes));
        }
        throw invalid(field, "Vui lòng chọn quà cho điểm giao này");
    }

    private void checkLines(List<ShipmentLineRequest> selected, Map<Long, Integer> remaining, String field) {
        var seen = new HashSet<Long>();
        long count = 0;
        for (int i = 0; i < selected.size(); i++) {
            var line = selected.get(i);
            String path = field + "[" + i + "]";
            Long id = line.maMucGioHang();
            Integer available = remaining.get(id);
            if (available == null) {
                throw invalid(path + ".maMucGioHang", "Dòng quà này không còn trong giỏ");
            }
            if (!seen.add(id)) {
                throw invalid(path + ".maMucGioHang", "Dòng quà bị lặp tại điểm giao này");
            }
            if (line.soLuong() > available) {
                throw invalid(path + ".soLuong", "Dòng quà này vượt số hộp trong giỏ");
            }
            remaining.put(id, available - line.soLuong());
            count += line.soLuong();
        }
        if (count != boxes) {
            throw invalid(field, "Số hộp tại điểm giao chưa khớp");
        }
    }

    private static AppException invalid(String field, String message) {
        return AppException.forField(ErrorCode.INVALID_SHIPMENT_ALLOCATION, field, message);
    }
}
