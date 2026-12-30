package vn.quatangviet.backend.controller.location;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import vn.quatangviet.backend.controller.AbstractWebContractTest;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LocationControllerTest extends AbstractWebContractTest {

    private static final String PROVINCES = "/api/v1/locations/provinces";
    private static final String WARDS = PROVINCES + "/{code}/wards";

    @Test
    void anonymousLookupPreservesLeadingZeros() throws Exception {
        mvc.perform(get(PROVINCES))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].maTinh").value("01"))
                .andExpect(jsonPath("$.data[0].tenTinh").value("Thành phố Hà Nội"));

        mvc.perform(get(WARDS, "01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].maPhuongXa").value("00004"))
                .andExpect(jsonPath("$.data[0].tenPhuongXa").value("Phường Ba Đình"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"1", "001", "ab"})
    void invalidCodeReturnsFieldError(String code) throws Exception {
        mvc.perform(get(WARDS, code))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.fields.code").value("Mã tỉnh phải gồm hai chữ số"));
    }

    @Test
    void unknownProvinceReturnsNotFound() throws Exception {
        mvc.perform(get(WARDS, "99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error.code").value("NOT_FOUND"))
                .andExpect(jsonPath("$.error.fields.code").exists());
    }
}
