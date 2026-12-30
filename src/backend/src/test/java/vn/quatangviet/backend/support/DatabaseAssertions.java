package vn.quatangviet.backend.support;

import org.junit.jupiter.api.function.Executable;
import org.springframework.dao.DataAccessException;

import java.sql.SQLException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

public final class DatabaseAssertions {

    private DatabaseAssertions() {
    }

    public static void assertCheckViolation(String constraint, Executable operation) {
        var cause = assertThrows(DataAccessException.class, operation).getMostSpecificCause();
        assertThat(cause).isInstanceOf(SQLException.class);
        assertThat(cause.getMessage()).containsIgnoringCase(constraint);
    }
}
