package vn.quatangviet.backend.service.catalog;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.CatalogMapper;
import vn.quatangviet.backend.model.dto.catalog.ProductListResponse;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.Comparator;

@Service
@Transactional(readOnly = true)
public class ProductDiscoveryService {
    private static final PageRequest DISPLAY = PageRequest.of(0, 8);
    private final HopQuaRepository products;
    private final NguoiDungRepository users;
    private final CatalogMapper mapper;
    private final Clock clock;

    public ProductDiscoveryService(HopQuaRepository products, NguoiDungRepository users,
                                   CatalogMapper mapper, @Qualifier("analyticsClock") Clock clock) {
        this.products = products;
        this.users = users;
        this.mapper = mapper;
        this.clock = clock;
    }

    public ProductListResponse similar(String slug) {
        var source = products.findByDuongDanSlugAndTrangThai(slug, "ACTIVE")
                .filter(gift -> Boolean.TRUE.equals(gift.getDanhMuc().getTrangThai()))
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
        return cards(products.similarGifts(source.getMaHopQua(), source.getDanhMuc().getMaDanhMuc(),
                source.getGiaCoBan(), DISPLAY));
    }

    public ProductListResponse bestSellers() {
        return cards(products.rankedGifts(TrangThaiDon.DELIVERED, true, DISPLAY));
    }

    public ProductListResponse recent(Long userId) {
        requireBuyer(userId);
        return cards(viewed(userId));
    }

    public ProductListResponse personal(Long userId) {
        requireBuyer(userId);
        var viewed = viewed(userId);
        Set<Long> categories = new LinkedHashSet<>(products.purchasedCategories(userId, TrangThaiDon.DELIVERED, DISPLAY));
        viewed.forEach(gift -> categories.add(gift.getDanhMuc().getMaDanhMuc()));
        var result = new LinkedHashSet<HopQua>();
        if (!categories.isEmpty()) {
            var candidates = PageRequest.of(0, DISPLAY.getPageSize() + viewed.size());
            result.addAll(products.preferredGifts(categories, TrangThaiDon.DELIVERED, candidates));
            result.removeAll(viewed);
        }
        if (result.size() < DISPLAY.getPageSize()) {
            result.addAll(products.rankedGifts(TrangThaiDon.DELIVERED, false, DISPLAY));
        }
        return cards(result.stream().limit(DISPLAY.getPageSize()).toList());
    }

    private List<HopQua> viewed(Long userId) {
        var now = LocalDateTime.now(clock);
        var ids = products.recentProductIds(userId, now.minusDays(30), now, DISPLAY);
        if (ids.isEmpty()) return List.of();
        return products.availableByIds(ids).stream()
                .sorted(Comparator.comparingInt(gift -> ids.indexOf(gift.getMaHopQua()))).toList();
    }

    private void requireBuyer(Long userId) {
        var user = users.findById(userId).orElseThrow(() -> new AppException(ErrorCode.UNAUTHORIZED));
        if (!"ACTIVE".equals(user.getTrangThai())) throw new AppException(ErrorCode.ACCOUNT_DISABLED);
        if (!Set.of("KHACH_HANG", "DOANH_NGHIEP").contains(user.getVaiTro()))
            throw new AppException(ErrorCode.FORBIDDEN);
    }

    private ProductListResponse cards(List<HopQua> gifts) {
        return new ProductListResponse(gifts.stream().map(mapper::toProductSummary).toList());
    }
}
