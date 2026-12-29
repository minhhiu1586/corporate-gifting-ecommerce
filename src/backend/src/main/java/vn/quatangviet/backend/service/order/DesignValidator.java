package vn.quatangviet.backend.service.order;

import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;

final class DesignValidator {

    private DesignValidator() {}

    static void check(Long userId, HopQua product, ThietKeCaNhan design) {
        if (design == null) {
            return;
        }
        if (!userId.equals(design.getNguoiDung().getMaNguoiDung())) {
            throw new AppException(ErrorCode.DESIGN_NOT_FOUND);
        }
        if (!product.getMaHopQua().equals(design.getHopQua().getMaHopQua())) {
            throw new AppException(ErrorCode.DESIGN_PRODUCT_MISMATCH);
        }
        if (!Boolean.TRUE.equals(product.getChoPhepCaNhanHoa())) {
            throw new AppException(ErrorCode.PRODUCT_NOT_CUSTOMIZABLE);
        }
    }
}
