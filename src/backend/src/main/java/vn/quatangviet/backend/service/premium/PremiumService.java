package vn.quatangviet.backend.service.premium;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.premium.PremiumStatus;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.design.ThietKeCaNhanRepository;
import vn.quatangviet.backend.repository.premium.GiaoDichPremiumRepository;

@Service
public class PremiumService {

    private final NguoiDungRepository users;
    private final ThietKeCaNhanRepository designs;
    private final GiaoDichPremiumRepository purchases;

    public PremiumService(NguoiDungRepository users, ThietKeCaNhanRepository designs,
                          GiaoDichPremiumRepository purchases) {
        this.users = users;
        this.designs = designs;
        this.purchases = purchases;
    }

    public boolean isActive(Long userId) {
        var expiry = purchases.latestExpiry(userId);
        return expiry != null && expiry.isAfter(PremiumPlan.now());
    }

    @Transactional(readOnly = true)
    public PremiumStatus status(Long userId) {
        var expiry = purchases.latestExpiry(userId);
        boolean active = expiry != null && expiry.isAfter(PremiumPlan.now());
        return new PremiumStatus(active, expiry, PremiumPlan.PRICE, PremiumPlan.DAYS,
                PremiumPlan.PER_BOX, PremiumPlan.favoriteLimit(active), designs.favoriteIds(userId));
    }

    @Transactional
    public PremiumStatus favorite(Long userId, Long designId, boolean selected) {
        lockOwner(userId);
        if (!designs.existsByMaThietKeAndNguoiDung_MaNguoiDung(designId, userId)) {
            throw new AppException(ErrorCode.DESIGN_NOT_FOUND);
        }
        var current = status(userId);
        var favorites = current.maThietKeYeuThich();
        if (favorites.contains(designId) == selected) {
            return current;
        }
        if (selected && favorites.size() >= current.gioiHanYeuThich()) {
            throw new AppException(ErrorCode.FAVORITE_LIMIT_REACHED);
        }
        if (designs.setFavorite(userId, designId, selected) != 1) {
            throw new AppException(ErrorCode.DESIGN_NOT_FOUND);
        }
        return status(userId);
    }

    NguoiDung lockOwner(Long userId) {
        return users.findLockedByMaNguoiDung(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }
}
