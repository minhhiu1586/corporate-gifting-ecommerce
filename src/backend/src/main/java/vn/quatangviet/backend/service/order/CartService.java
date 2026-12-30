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
        return pricing.calculateCart(userId, items);
    }

    @Transactional
    public CartItemMutationResponse addItem(Long userId, CartItemAddRequest request) {
        NguoiDung user = lockCartOwner(userId);
        HopQua product = products.findById(request.maHopQua())
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));

        ThietKeCaNhan design = findDesign(request.maThietKe());
        DesignValidator.check(userId, product, design);
        List<MucGioHang> items = cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(userId);
        long inCart = quantityOf(items, product);
        StockValidator.checkAddition(product, inCart, request.soLuong());

        int totalCartQty = OrderLimits.checkCart(items, product.getGiaCoBan(), request.soLuong());
        MucGioHang item = items.stream()
                .filter(row -> request.maHopQua().equals(row.getHopQua().getMaHopQua()))
                .filter(row -> Objects.equals(request.maThietKe(), designId(row)))
                .findFirst()
                .orElseGet(() -> newItem(user, product, design));
        item.setSoLuong(item.getSoLuong() + request.soLuong());
        item.markCartChanged();
        MucGioHang saved = cartItems.save(item);
        return new CartItemMutationResponse(saved.getMaMucGioHang(), totalCartQty);
    }

    @Transactional
    public CartItemUpdateResponse updateItem(Long userId, Long itemId, CartItemUpdateRequest request) {
        MucGioHang item = findItemForUpdate(userId, itemId);
        List<MucGioHang> items = cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(userId);
        long otherLines = quantityOf(items, item.getHopQua()) - item.getSoLuong();
        StockValidator.checkUpdate(item.getHopQua(), otherLines, request.soLuong());
        OrderLimits.checkCart(items, item.getHopQua().getGiaCoBan(), request.soLuong() - item.getSoLuong());
        if (!Objects.equals(item.getSoLuong(), request.soLuong())) {
            item.setSoLuong(request.soLuong());
            item.markCartChanged();
        }
        cartItems.save(item);

        CartResponse updated = pricing.calculateCart(userId, items);
        return new CartItemUpdateResponse(true, updated.tongTamTinhThanhToan());
    }

    @Transactional
    public DeleteResponse deleteItem(Long userId, Long itemId) {
        var removed = findItemForUpdate(userId, itemId);
        cartItems.delete(removed);
        cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(userId).stream()
                .findFirst().ifPresent(MucGioHang::markCartChanged);
        return new DeleteResponse(true);
    }

    private long quantityOf(List<MucGioHang> items, HopQua product) {
        return items.stream()
                .filter(item -> product.getMaHopQua().equals(item.getHopQua().getMaHopQua()))
                .mapToLong(MucGioHang::getSoLuong)
                .sum();
    }

    private ThietKeCaNhan findDesign(Long designId) {
        if (designId == null) {
            return null;
        }
        return designs.findById(designId)
                .orElseThrow(() -> new AppException(ErrorCode.DESIGN_NOT_FOUND));
    }

    private Long designId(MucGioHang item) {
        return item.getThietKeCaNhan() == null ? null : item.getThietKeCaNhan().getMaThietKe();
    }

    private MucGioHang newItem(NguoiDung user, HopQua product, ThietKeCaNhan design) {
        MucGioHang item = new MucGioHang();
        item.setNguoiDung(user);
        item.setHopQua(product);
        item.setThietKeCaNhan(design);
        item.setSoLuong(0);
        return item;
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
