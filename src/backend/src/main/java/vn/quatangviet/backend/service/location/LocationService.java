package vn.quatangviet.backend.service.location;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.location.ProvinceResponse;
import vn.quatangviet.backend.model.dto.location.WardResponse;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@Service
public class LocationService {

    private final List<ProvinceResponse> provinces;
    private final Map<String, List<WardResponse>> wardsByProvince;

    public LocationService(ObjectMapper mapper) throws IOException {
        try (var provinceFile = new ClassPathResource("data/provinces.json").getInputStream();
             var wardFile = new ClassPathResource("data/wards.json").getInputStream()) {
            provinces = List.of(mapper.readValue(provinceFile, ProvinceResponse[].class));
            wardsByProvince = mapper.readValue(wardFile, new TypeReference<>() {});
        }
        wardsByProvince.replaceAll((code, wards) -> List.copyOf(wards));
    }

    public List<ProvinceResponse> getProvinces() {
        return provinces;
    }

    public List<WardResponse> getWards(String code) {
        if (!code.matches("[0-9]{2}")) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "code", "Mã tỉnh phải gồm hai chữ số");
        }
        var wards = wardsByProvince.get(code);
        if (wards == null) {
            throw AppException.forField(ErrorCode.NOT_FOUND, "code", "Không tìm thấy tỉnh, thành phố này");
        }
        return wards;
    }
}
