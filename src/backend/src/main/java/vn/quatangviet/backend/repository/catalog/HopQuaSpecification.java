package vn.quatangviet.backend.repository.catalog;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import vn.quatangviet.backend.model.dto.catalog.ProductFilterCriteria;
import vn.quatangviet.backend.model.entity.DanhMuc;
import vn.quatangviet.backend.model.entity.HopQua;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class HopQuaSpecification {

    private HopQuaSpecification() {
    }

    public static Specification<HopQua> fromFilter(ProductFilterCriteria criteria) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            Join<HopQua, DanhMuc> categoryJoin = root.join("danhMuc", JoinType.INNER);

            predicates.add(cb.equal(root.get("trangThai"), "ACTIVE"));
            predicates.add(cb.ge(root.get("giaCoBan"), 1));
            predicates.add(cb.equal(root.get("giaCoBan"), cb.floor(root.get("giaCoBan"))));
            predicates.add(cb.isTrue(categoryJoin.get("trangThai")));

            if (hasText(criteria.q())) {
                String pattern = "%" + criteria.q().trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("tenHopQua")), pattern),
                        cb.like(cb.lower(root.get("moTaNgan")), pattern),
                        cb.like(cb.lower(root.get("maSku")), pattern)
                ));
            }
            if (hasText(criteria.category())) {
                predicates.add(cb.equal(
                        cb.lower(categoryJoin.get("duongDanSlug")),
                        criteria.category().trim().toLowerCase(Locale.ROOT)
                ));
            }
            if (hasText(criteria.dipLe())) {
                predicates.add(cb.equal(
                        cb.lower(categoryJoin.get("dipLe")),
                        criteria.dipLe().trim().toLowerCase(Locale.ROOT)
                ));
            }
            if (criteria.minPrice() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("giaCoBan"), criteria.minPrice()));
            }
            if (criteria.maxPrice() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("giaCoBan"), criteria.maxPrice()));
            }
            if (criteria.customizable() != null) {
                predicates.add(cb.equal(root.get("choPhepCaNhanHoa"), criteria.customizable()));
            }
            if (Boolean.TRUE.equals(criteria.onSale())) {
                predicates.add(cb.isNotNull(root.get("giaNiemYet")));
                predicates.add(cb.greaterThan(root.get("giaNiemYet"), root.get("giaCoBan")));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
