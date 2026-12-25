package com.meg.fithabit.workout;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

import com.meg.fithabit.TestcontainersConfiguration;

/** 整合測試：連真正的 PostgreSQL。每個測試結束會自動復原資料。 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class WorkoutMapperTests {

	private static final Instant START = Instant.parse("2026-01-01T12:00:00Z");
	private static final Instant END = START.plusSeconds(3600);

	@Autowired
	private WorkoutMapper mapper;

	@Test
	void 存進去再查出來內容一樣() {
		assertThat(mapper.insertIfAbsent(run(START))).isEqualTo(1);

		assertThat(mapper.findStartedBetween(START, END)).singleElement().satisfies(saved -> {
			assertThat(saved.id()).isNotNull();
			assertThat(saved).usingRecursiveComparison().ignoringFields("id").isEqualTo(run(START));
		});
	}

	@Test
	void 沒有距離和心率也能存() {
		mapper.insertIfAbsent(new Workout(null, WorkoutType.STRENGTH, START, 1800, null, null));

		assertThat(mapper.findStartedBetween(START, END)).singleElement().satisfies(saved -> {
			assertThat(saved.distanceMeters()).isNull();
			assertThat(saved.avgHeartRate()).isNull();
		});
	}

	@Test
	void 重複匯入不會多一筆也不會蓋掉改過的類型() {
		mapper.insertIfAbsent(new Workout(null, WorkoutType.SWIM, START, 1800, 500, 130));

		int inserted = mapper.insertIfAbsent(new Workout(null, WorkoutType.OTHER, START, 1800, 500, 130));

		assertThat(inserted).isZero();
		assertThat(mapper.findStartedBetween(START, END)).extracting(Workout::type).containsExactly(WorkoutType.SWIM);
	}

	@Test
	void 查詢包含開始時間但不含結束時間() {
		mapper.insertIfAbsent(run(END));
		mapper.insertIfAbsent(run(START));
		mapper.insertIfAbsent(run(START.minusSeconds(1)));

		assertThat(mapper.findStartedBetween(START, END)).extracting(Workout::startedAt).containsExactly(START);
	}

	private static Workout run(Instant startedAt) {
		return new Workout(null, WorkoutType.RUN, startedAt, 1800, 5000, 150);
	}
}
