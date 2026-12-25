package com.meg.fithabit.workout;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.meg.fithabit.TestcontainersConfiguration;

/** 不用 @Transactional：要確認失敗時程式自己會復原，不是靠測試復原。 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class WorkoutControllerTests {

	private static final Instant START = Instant.parse("2026-01-01T12:00:00Z");

	@Autowired
	private MockMvc mvc;
	@Autowired
	private WorkoutMapper mapper;
	@Autowired
	private JdbcTemplate jdbc;

	private long gym;
	private long pool;

	@BeforeEach
	void setUp() {
		jdbc.update("DELETE FROM workout");
		gym = save(WorkoutType.OTHER, 0, null);
		pool = save(WorkoutType.OTHER, 1, 450);
		save(WorkoutType.OTHER, 2, 165);
		save(WorkoutType.RUN, 3, 5000);
	}

	@Test
	void 列出紀錄由新到舊並可篩選類型() throws Exception {
		mvc.perform(get("/api/workouts")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(4))
				.andExpect(jsonPath("$[0].type").value("RUN"));
		mvc.perform(get("/api/workouts").param("type", "OTHER")).andExpect(jsonPath("$.length()").value(3))
				.andExpect(jsonPath("$[0].distanceMeters").value(165));
	}

	@Test
	void 建議清單可以直接送回去套用() throws Exception {
		String suggestions = mvc.perform(get("/api/workouts/type-suggestions")).andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2)).andReturn().getResponse().getContentAsString();
		assertThat(typeOf(gym)).isEqualTo("OTHER");

		change(suggestions).andExpect(status().isOk()).andExpect(jsonPath("$.updated").value(2));

		assertThat(typeOf(gym)).isEqualTo("STRENGTH");
		assertThat(typeOf(pool)).isEqualTo("SWIM");
		mvc.perform(get("/api/workouts/type-suggestions")).andExpect(jsonPath("$.length()").value(0));
	}

	@Test
	void 其中一筆不存在時全部不改() throws Exception {
		change("[{\"id\":" + gym + ",\"type\":\"STRENGTH\"},{\"id\":-1,\"type\":\"SWIM\"}]")
				.andExpect(status().isNotFound());

		assertThat(typeOf(gym)).isEqualTo("OTHER");
	}

	@Test
	void 其中一筆內容不完整時全部不改() throws Exception {
		change("[{\"id\":" + gym + ",\"type\":\"STRENGTH\"},{\"id\":" + pool + "}]").andExpect(status().isBadRequest());

		assertThat(typeOf(gym)).isEqualTo("OTHER");
	}

	@ParameterizedTest
	@ValueSource(strings = { "[{\"id\":1,\"type\":\"YOGA\"}]", "[{\"id\":1}]", "[{\"type\":\"SWIM\"}]", "[null]" })
	void 內容不合理時回400(String body) throws Exception {
		change(body).andExpect(status().isBadRequest());
	}

	/** 其他測試共用同一個資料庫，用完要清空。 */
	@AfterEach
	void cleanUp() {
		jdbc.update("DELETE FROM workout");
	}

	private ResultActions change(String body) throws Exception {
		return mvc.perform(patch("/api/workouts").contentType(MediaType.APPLICATION_JSON).content(body));
	}

	private long save(WorkoutType type, int daysLater, Integer meters) {
		Instant startedAt = START.plusSeconds(daysLater * 86400L);
		mapper.insertIfAbsent(new Workout(null, type, startedAt, 1800, meters, 120));
		return mapper.findStartedBetween(startedAt, startedAt.plusSeconds(1)).getFirst().id();
	}

	private String typeOf(long id) {
		return jdbc.queryForObject("SELECT type FROM workout WHERE id = ?", String.class, id);
	}
}
