package vn.quatangviet.backend.service.review;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.common.PaginationMeta;
import vn.quatangviet.backend.model.dto.review.*;
import vn.quatangviet.backend.model.entity.*;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.review.DanhGiaHopQuaRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;
import vn.quatangviet.backend.service.order.OrderAccessService;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ReviewService {

    private final DanhGiaHopQuaRepository reviews;
    private final OrderAccessService access;
    private final ChiTietDonRepository lines;
    private final HopQuaRepository products;
    private final NguoiDungRepository users;
    private final SecurityAuditService audit;

    public ReviewService(DanhGiaHopQuaRepository reviews, OrderAccessService access, ChiTietDonRepository lines,
                         HopQuaRepository products, NguoiDungRepository users, SecurityAuditService audit) {
        this.reviews = reviews;
        this.access = access;
        this.lines = lines;
        this.products = products;
        this.users = users;
        this.audit = audit;
    }

    public StoreReviews storefront(Integer stars, int page, int limit) {
        return storefront(stars, null, page, limit);
    }

    public StoreReviews storefront(Integer stars, Boolean hasPhotos, int page, int limit) {
        if (stars != null && (stars < 1 || stars > 5)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Vui lòng chọn từ 1 đến 5 sao");
        }
        boolean withPhotos = Boolean.TRUE.equals(hasPhotos);
        var paging = pagination(page, limit).withSort(Sort.by("ngayTao", "maDanhGia").descending());
        var counts = new java.util.TreeMap<Integer, Long>();
        long total = 0;
        long sum = 0;
        for (var row : reviews.countByStars()) {
            counts.put(row.getStars(), row.getTotal());
            total += row.getTotal();
            sum += row.getStars() * row.getTotal();
        }
        var average = total == 0 ? null : BigDecimal.valueOf(sum).divide(BigDecimal.valueOf(total), 1, RoundingMode.HALF_UP);
        var matched = withPhotos
                ? reviews.publicReviewsFiltered(stars, true, paging)
                : reviews.publicReviews(stars, paging);
        var items = matched.stream().map(review -> {
            var gift = review.getHopQua();
            return new StoreReview(item(review), gift.getTenHopQua(), gift.getDuongDanSlug(), gift.getAnhDaiDienUrl());
        }).toList();
        return new StoreReviews(items, total, average, counts);
    }

    public long countStorefront(Integer stars, Boolean hasPhotos, StoreReviews data) {
        if (Boolean.TRUE.equals(hasPhotos)) {
            return reviews.countPublicReviewsFiltered(stars, true);
        }
        return stars == null ? data.soDanhGia() : data.theoSao().getOrDefault(stars, 0L);
    }

    public ReviewPage product(String slug, int page, int limit) {
        return product(slug, null, null, page, limit);
    }

    public ReviewPage product(String slug, Integer stars, Boolean hasPhotos, int page, int limit) {
        if (stars != null && (stars < 1 || stars > 5)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Vui lòng chọn từ 1 đến 5 sao");
        }
        var pagination = pagination(page, limit);
        Long id = products.findByDuongDanSlugAndTrangThai(slug, "ACTIVE")
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND)).getMaHopQua();
        var summary = reviews.summarize(id);
        long total = summary.getTotal();
        boolean withPhotos = Boolean.TRUE.equals(hasPhotos);
        boolean filtered = stars != null || withPhotos;
        var items = (filtered
                ? reviews.findProductReviewsFiltered(id, stars, withPhotos, pagination)
                : reviews.findByHopQua_MaHopQuaAndBiAnFalse(id, pagination))
                .stream().map(this::item).toList();
        long filteredTotal = filtered
                ? reviews.countProductReviewsFiltered(id, stars, withPhotos)
                : total;
        BigDecimal average = total == 0 ? null
                : BigDecimal.valueOf(summary.getAverageStars()).setScale(1, RoundingMode.HALF_UP);
        return new ReviewPage(new ProductReviews(items, average, total, summary.getLowRatings()),
                new PaginationMeta(page, limit, filteredTotal, (int) Math.ceil((double) filteredTotal / limit)));
    }

    public List<ManagedReview> mine(Long userId, String code) {
        var order = access.loadOwnedOrder(userId, code);
        requireBuyer(order);
        return reviews.findByDonHang_MaDonHangOrderByMaDanhGiaAsc(order.getMaDonHang())
                .stream().map(this::managed).toList();
    }

    @Transactional
    public ManagedReview create(Long userId, String code, Long productId, ReviewRequest request) {
        var order = deliveredOrder(userId, code);
        var product = lines.findByDonHang_MaDonHangOrderByMaDongDonAsc(order.getMaDonHang()).stream()
                .map(ChiTietDon::getHopQua).filter(gift -> productId.equals(gift.getMaHopQua())).findFirst()
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_PRODUCT_INVALID));
        if (reviews.existsByDonHang_MaDonHangAndHopQua_MaHopQua(order.getMaDonHang(), productId)) {
            throw new AppException(ErrorCode.REVIEW_DUPLICATE);
        }
        return managed(reviews.save(new DanhGiaHopQua(order, product, request.soSao(), request.nhanXet())));
    }

    @Transactional
    public ManagedReview edit(Long userId, String code, Long productId, ReviewRequest request) {
        var order = deliveredOrder(userId, code);
        var review = reviews.findLockedByDonHang_MaDonHangAndHopQua_MaHopQua(order.getMaDonHang(), productId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_FOUND));
        review.edit(request.soSao(), request.nhanXet());
        return managed(review);
    }

    public Page<ManagedReview> listForAdmin(Long adminId, Boolean hidden, int page, int limit) {
        requireAdmin(adminId);
        var pagination = pagination(page, limit);
        var result = hidden == null ? reviews.findAll(pagination) : reviews.findByBiAn(hidden, pagination);
        return result.map(this::managed);
    }

    @Transactional
    public ManagedReview moderate(Long adminId, Long id, ModerationRequest request, String ip) {
        var admin = requireAdmin(adminId);
        var review = reviews.findLockedByMaDanhGia(id)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_FOUND));
        if (review.isBiAn() != request.biAn()) {
            review.moderate(request.biAn(), request.lyDo());
            String action = request.biAn() ? "Ẩn đánh giá " : "Khôi phục đánh giá ";
            audit.recordEvent(admin, "ADMIN_ACTION", "LOW", "/api/v1/admin/reviews/" + id + "/visibility",
                    ip, action + id + ". " + review.getLyDoKiemDuyet());
        }
        return managed(review);
    }

    DonHang deliveredOrder(Long userId, String code) {
        var order = access.lockOwnedOrder(userId, code);
        requireBuyer(order);
        if (order.getTrangThai() != TrangThaiDon.DELIVERED) {
            throw new AppException(ErrorCode.REVIEW_NOT_DELIVERED);
        }
        return order;
    }

    private void requireBuyer(DonHang order) {
        var buyer = order.getNguoiDung();
        if (!"ACTIVE".equals(buyer.getTrangThai())) {
            throw new AppException(ErrorCode.ACCOUNT_DISABLED);
        }
        if (!List.of("KHACH_HANG", "DOANH_NGHIEP").contains(buyer.getVaiTro())) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
    }

    private NguoiDung requireAdmin(Long id) {
        return users.findById(id).filter(user -> "ACTIVE".equals(user.getTrangThai()) && "ADMIN".equals(user.getVaiTro()))
                .orElseThrow(() -> new AppException(ErrorCode.FORBIDDEN));
    }

    private PageRequest pagination(int page, int limit) {
        if (page < 1 || limit < 1 || limit > 50 || (long) (page - 1) * limit > Integer.MAX_VALUE) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Vui lòng kiểm tra trang và số lượt");
        }
        return PageRequest.of(page - 1, limit, Sort.by("maDanhGia").descending());
    }

    private ReviewItem item(DanhGiaHopQua review) {
        String reviewerName = review.getDonHang() != null && review.getDonHang().getNguoiDung() != null
                ? review.getDonHang().getNguoiDung().getHoTen()
                : null;
        return new ReviewItem(review.getMaDanhGia(), review.getHopQua().getMaHopQua(), reviewerName, review.getSoSao(),
                review.getNhanXet(), review.getNgayTao(), review.getNgayCapNhat(),
                review.getPhotos().stream().map(photo -> new ReviewPhoto(photo.getMaAnh(), photo.getUrl())).toList());
    }

    private ManagedReview managed(DanhGiaHopQua review) {
        return new ManagedReview(item(review), review.isBiAn(), review.getLyDoKiemDuyet());
    }
}
