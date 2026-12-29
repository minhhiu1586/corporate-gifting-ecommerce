package vn.quatangviet.backend.mapper;

import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.address.AddressRequest;
import vn.quatangviet.backend.model.dto.address.AddressResponse;
import vn.quatangviet.backend.model.entity.DiaChiGiaoHang;
import vn.quatangviet.backend.service.location.LocationService;

import java.math.RoundingMode;

@Component
public class AddressMapper {

    private final LocationService locations;

    public AddressMapper(LocationService locations) {
        this.locations = locations;
    }

    public void apply(AddressRequest request, DiaChiGiaoHang address) {
        locations.validateAddress(request.maTinh(), request.maPhuongXa());
        address.setTenDiaChi(request.tenDiaChi());
        address.setTenNguoiNhan(request.tenNguoiNhan());
        address.setSdtNguoiNhan(request.sdtNguoiNhan());
        address.setDiaChiChiTiet(request.diaChiChiTiet());
        address.setMaTinh(request.maTinh());
        address.setMaPhuongXa(request.maPhuongXa());
        address.setViDo(request.viDo().setScale(6, RoundingMode.HALF_UP));
        address.setKinhDo(request.kinhDo().setScale(6, RoundingMode.HALF_UP));
    }

    public AddressResponse toResponse(DiaChiGiaoHang address) {
        return new AddressResponse(address.getMaDiaChi(), address.getTenDiaChi(),
                address.getTenNguoiNhan(), address.getSdtNguoiNhan(), address.getDiaChiChiTiet(),
                address.getMaTinh(), locations.provinceName(address.getMaTinh()),
                address.getMaPhuongXa(), locations.wardName(address.getMaTinh(), address.getMaPhuongXa()),
                address.getViDo(), address.getKinhDo(), address.isMacDinh());
    }
}
