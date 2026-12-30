package vn.quatangviet.backend.service.catalog;

import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.DoiTuongNhan;
import vn.quatangviet.backend.model.entity.HopQua;

import java.util.EnumSet;
import java.util.List;

final class RecipientLabels {
    private RecipientLabels() {}

    static DoiTuongNhan parse(String value) {
        if (value == null) return null;
        try {
            return DoiTuongNhan.valueOf(value.strip());
        } catch (IllegalArgumentException ex) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "doiTuongNhan",
                    "Vui lòng chọn đúng nhóm người nhận");
        }
    }

    static void apply(HopQua gift, List<String> values) {
        if (values == null) return;
        var labels = EnumSet.noneOf(DoiTuongNhan.class);
        for (String value : values) {
            if (value == null || !labels.add(parse(value))) {
                throw AppException.forField(ErrorCode.VALIDATION_ERROR, "doiTuongNhan",
                        "Vui lòng kiểm tra lại nhóm người nhận");
            }
        }
        gift.replaceRecipients(labels);
    }
}
