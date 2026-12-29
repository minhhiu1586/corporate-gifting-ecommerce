package vn.quatangviet.backend.service.location;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import vn.quatangviet.backend.model.dto.location.ProvinceResponse;
import vn.quatangviet.backend.model.dto.location.WardResponse;

import java.io.IOException;
import java.util.HashSet;

import static org.assertj.core.api.Assertions.assertThat;

class LocationServiceTest {

    @Test
    void everyProvinceHasWardsWithUniqueCodes() throws IOException {
        var locations = new LocationService(new ObjectMapper());
        var provinces = locations.getProvinces();
        assertThat(provinces).hasSize(34).extracting(ProvinceResponse::maTinh).doesNotHaveDuplicates();

        var codes = new HashSet<String>();
        for (var province : provinces) {
            assertThat(province.maTinh()).matches("[0-9]{2}");
            assertThat(province.tenTinh()).isNotBlank();
            var wards = locations.getWards(province.maTinh());
            assertThat(wards).isNotEmpty();
            for (var ward : wards) {
                assertThat(ward.maPhuongXa()).matches("[0-9]{5}");
                assertThat(ward.tenPhuongXa()).isNotBlank();
                assertThat(codes.add(ward.maPhuongXa())).as(ward.maPhuongXa()).isTrue();
            }
        }
        assertThat(codes).hasSize(3321);
    }

    @Test
    void returnsOnlyWardsOfRequestedProvince() throws IOException {
        var locations = new LocationService(new ObjectMapper());
        var saiGon = new WardResponse("26740", "Phường Sài Gòn");
        assertThat(locations.getWards("79")).hasSize(168)
                .contains(saiGon, new WardResponse("26732", "Đặc khu Côn Đảo"));
        assertThat(locations.getWards("01")).contains(new WardResponse("00004", "Phường Ba Đình"))
                .doesNotContain(saiGon);
    }
}
