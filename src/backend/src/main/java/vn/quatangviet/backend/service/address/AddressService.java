package vn.quatangviet.backend.service.address;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.AddressMapper;
import vn.quatangviet.backend.model.dto.address.AddressRequest;
import vn.quatangviet.backend.model.dto.address.AddressResponse;
import vn.quatangviet.backend.model.entity.DiaChiGiaoHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.address.DiaChiGiaoHangRepository;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

import java.util.List;

@Service
@Transactional
public class AddressService {

    private final DiaChiGiaoHangRepository addresses;
    private final NguoiDungRepository users;
    private final AddressMapper mapper;
    private final int personalLimit;
    private final int businessLimit;

    public AddressService(DiaChiGiaoHangRepository addresses, NguoiDungRepository users, AddressMapper mapper,
                          @Value("${app.address-book.personal-limit}") int personalLimit,
                          @Value("${app.address-book.business-limit}") int businessLimit) {
        this.addresses = addresses;
        this.users = users;
        this.mapper = mapper;
        this.personalLimit = personalLimit;
        this.businessLimit = businessLimit;
    }

    @Transactional(readOnly = true)
    public List<AddressResponse> list(Long userId) {
        return addresses.findByNguoiDung_MaNguoiDungOrderByMacDinhDescMaDiaChiDesc(userId)
                .stream().map(mapper::toResponse).toList();
    }

    public AddressResponse create(Long userId, AddressRequest request) {
        var owner = lockOwner(userId);
        int limit = "DOANH_NGHIEP".equals(owner.getVaiTro()) ? businessLimit : personalLimit;
        long count = addresses.countByNguoiDung(owner);
        if (count >= limit) {
            throw new AppException(ErrorCode.ADDRESS_LIMIT_REACHED, "Bạn chỉ được lưu tối đa " + limit + " địa chỉ");
        }

        var address = new DiaChiGiaoHang(owner);
        mapper.apply(request, address);
        if (count == 0) {
            address.markDefault();
        }
        return mapper.toResponse(addresses.save(address));
    }

    public AddressResponse update(Long userId, Long id, AddressRequest request) {
        var address = findAddress(lockOwner(userId), id);
        mapper.apply(request, address);
        return mapper.toResponse(address);
    }

    public AddressResponse setDefault(Long userId, Long id) {
        var owner = lockOwner(userId);
        var address = findAddress(owner, id);
        if (!address.isMacDinh()) {
            addresses.findByNguoiDungAndMacDinhTrue(owner).ifPresent(DiaChiGiaoHang::clearDefault);
            addresses.flush();
            address.markDefault();
        }
        return mapper.toResponse(address);
    }

    public void delete(Long userId, Long id) {
        var owner = lockOwner(userId);
        var address = findAddress(owner, id);
        addresses.delete(address);
        if (address.isMacDinh()) {
            addresses.flush();
            addresses.findFirstByNguoiDungOrderByMaDiaChiDesc(owner).ifPresent(DiaChiGiaoHang::markDefault);
        }
    }

    private NguoiDung lockOwner(Long userId) {
        return users.findLockedByMaNguoiDung(userId)
                .orElseThrow(() -> new AppException(ErrorCode.SESSION_USER_NOT_FOUND));
    }

    private DiaChiGiaoHang findAddress(NguoiDung owner, Long id) {
        return addresses.findByMaDiaChiAndNguoiDung(id, owner)
                .orElseThrow(() -> new AppException(ErrorCode.ADDRESS_NOT_FOUND));
    }
}
