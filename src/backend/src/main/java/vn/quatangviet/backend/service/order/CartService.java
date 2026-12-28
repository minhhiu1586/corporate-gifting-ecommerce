package vn.quatangviet.backend.service.order;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.order.CartItemAddRequest;
import vn.quatangviet.backend.model.dto.order.CartItemMutationResponse;
import vn.quatangviet.backend.model.dto.order.CartItemUpdateRequest;
import vn.quatangviet.backend.model.dto.order.CartItemUpdateResponse;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.model.dto.order.DeleteResponse;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.repository.design.ThietKeCaNhanRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class CartService {

    private final MucGioHangRepository cartItems;
    private final HopQuaRepository products;
    private final ThietKeCaNhanRepository designs;
    private final NguoiDungRepository users;
    private final PricingCalculator pricing;

    public CartService(
            MucGioHangRepository cartItems,
            HopQuaRepository products,
            ThietKeCaNhanRepository designs,
            NguoiDungRepository users,
            PricingCalculator pricing) {
        this.cartItems = cartItems;
        this.products = products;
        this.designs = designs;
        this.users = users;
        this.pricing = pricing;
    }

    @Transactional(readOnly = true)
    public CartResponse getCart(Long userId) {
        List<MucGioHang> items = cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(userId);
        return pricing.calculateCart(items);
    }

    @Transactional
    public CartItemMutationResponse addItem(Long userId, CartItemAddRequest request) {
        NguoiDung user = lockCartOwner(userId);
        HopQua product = products.findById(request.maHopQua())
                .filter(p -> "ACTIVE".equalsIgnoreCase(p.getTrangThai()))
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));

        ThietKeCaNhan design = null;
        if (request.maThietKe() != null) {
            design = designs.findById(request.maThietKe())
                    .filter(d -> Objects.equals(d.getNguoiDung().getMaNguoiDung(), userId))
                    .orElseThrow(() -> new AppException(ErrorCode.DESIGN_NOT_FOUND));
        }

        Optional<MucGioHang> existing = design != null
                ? cartItems.findByNguoiDung_MaNguoiDungAndHopQua_MaHopQuaAndThietKeCaNhan_MaThietKe(
                        userId, product.getMaHopQua(), design.getMaThietKe())
                : cartItems.findByNguoiDung_MaNguoiDungAndHopQua_MaHopQuaAndThietKeCaNhanIsNull(
                        userId, product.getMaHopQua());

        MucGioHang item = existing.orElseGet(() -> {
            MucGioHang fresh = new MucGioHang();
            fresh.setNguoiDung(user);
            fresh.setHopQua(product);
            return fresh;
        });
        if (design != null) {
            item.setThietKeCaNhan(design);
        }

        int newQty = existing.isPresent() ? item.getSoLuong() + request.soLuong() : request.soLuong();
        if (newQty > product.getTonKho()) {
            throw new AppException(ErrorCode.OUT_OF_STOCK);
        }
        item.setSoLuong(newQty);
        MucGioHang saved = cartItems.save(item);

        int totalCartQty = cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(userId)
                .stream()
                .mapToInt(MucGioHang::getSoLuong)
                .sum();
        return new CartItemMutationResponse(saved.getMaMucGioHang(), totalCartQty);
    }

    @Transactional
    public CartItemUpdateResponse updateItem(Long userId, Long itemId, CartItemUpdateRequest request) {
        MucGioHang item = findItemForUpdate(userId, itemId);
        if (request.soLuong() > item.getHopQua().getTonKho()) {
            throw new AppException(ErrorCode.OUT_OF_STOCK);
        }
        item.setSoLuong(request.soLuong());
        cartItems.save(item);

        CartResponse updated = getCart(userId);
        return new CartItemUpdateResponse(true, updated.tongTamTinhThanhToan());
    }

    @Transactional
    public DeleteResponse deleteItem(Long userId, Long itemId) {
        cartItems.delete(findItemForUpdate(userId, itemId));
        return new DeleteResponse(true);
    }

    private NguoiDung lockCartOwner(Long userId) {
        return users.findLockedByMaNguoiDung(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }

    private MucGioHang findItemForUpdate(Long userId, Long itemId) {
        lockCartOwner(userId);
        MucGioHang item = cartItems.findById(itemId)
                .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));
        if (!Objects.equals(item.getNguoiDung().getMaNguoiDung(), userId)) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
        return item;
    }
}
