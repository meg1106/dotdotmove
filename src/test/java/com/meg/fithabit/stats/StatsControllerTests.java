package com.meg.fithabit.stats;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class StatsControllerTests {

	private final WeeklyRunningService service = mock();
	private MockMvc mvc;

	@BeforeEach
	void setUp() {
		mvc = MockMvcBuilders.standaloneSetup(new StatsController(service)).build();
	}

	@Test
	void 預設查12週並回傳日期字串() throws Exception {
		when(service.recentWeeks(12))
				.thenReturn(List.of(new WeeklyRunning(LocalDate.parse("2026-01-26"), 2, 8000, 3000)));

		mvc.perform(get("/api/stats/weekly-running")).andExpect(status().isOk())
				.andExpect(jsonPath("$[0].weekStart").value("2026-01-26"))
				.andExpect(jsonPath("$[0].distanceMeters").value(8000));
	}

	@ParameterizedTest
	@ValueSource(strings = { "0", "105", "abc" })
	void 週數不合理時回400(String weeks) throws Exception {
		mvc.perform(get("/api/stats/weekly-running").param("weeks", weeks)).andExpect(status().isBadRequest());
	}
}
