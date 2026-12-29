package vn.quatangviet.backend.service.order;

import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.HopQua;

final class StockValidator {

    private StockValidator() {}

    static void checkAddition(HopQua product, long inCart, int quantity) {
        checkAvailable(product);
        long remaining = product.getTonKho() - inCart;
        if (remaining < 0) {
            throw new AppException(ErrorCode.OUT_OF_STOCK, product.getTenHopQua() + " chỉ còn " + product.getTonKho() + " hộp");
        }
        if (remaining == 0) {
            throw new AppException(ErrorCode.OUT_OF_STOCK, "Bạn đã thêm đủ " + inCart + " hộp hiện có");
        }
        if (quantity > remaining) {
            throw new AppException(ErrorCode.OUT_OF_STOCK, "Bạn chỉ có thể thêm " + remaining + " hộp nữa");
        }
    }

    static void checkUpdate(HopQua product, long otherLines, int quantity) {
        checkAvailable(product);
        long maximum = product.getTonKho() - otherLines;
        if (maximum <= 0) {
            throw new AppException(ErrorCode.OUT_OF_STOCK, "Vui lòng giảm số hộp ở dòng khác");
        }
        if (quantity > maximum) {
            throw new AppException(ErrorCode.OUT_OF_STOCK, "Dòng này chỉ chọn được tối đa " + maximum + " hộp");
        }
    }

    static void checkAvailable(HopQua product) {
        if (!"ACTIVE".equalsIgnoreCase(product.getTrangThai())) {
            throw new AppException(ErrorCode.PRODUCT_UNAVAILABLE, product.getTenHopQua() + " đã ngừng bán");
        }
        if (product.getTonKho() <= 0) {
            throw new AppException(ErrorCode.OUT_OF_STOCK, product.getTenHopQua() + " đã hết hàng");
        }
    }
}
