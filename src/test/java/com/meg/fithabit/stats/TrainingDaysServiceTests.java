package com.meg.fithabit.stats;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.meg.fithabit.workout.Workout;
import com.meg.fithabit.workout.WorkoutMapper;
import com.meg.fithabit.workout.WorkoutType;

class TrainingDaysServiceTests {

	private final WorkoutMapper mapper = mock();
	private final TrainingDaysService service = new TrainingDaysService(mapper);

	@Test
	void 同一天同類型合成一筆並由舊到新() {
		when(mapper.findByType(WorkoutType.RUN)).thenReturn(List.of(run("2026-05-21T14:00:00Z", 3000),
				run("2026-05-21T12:00:00Z", 5000), run("2026-05-10T08:00:00Z", 1000)));

		assertThat(service.days(WorkoutType.RUN)).containsExactly(
				new TrainingDay(LocalDate.parse("2026-05-10"), WorkoutType.RUN, 1, 1800, 1000),
				new TrainingDay(LocalDate.parse("2026-05-21"), WorkoutType.RUN, 2, 3600, 8000));
	}

	@Test
	void 不指定類型時同一天不同類型分開() {
		when(mapper.findByType(null)).thenReturn(List.of(workout(WorkoutType.STRENGTH, "2026-05-21T14:00:00Z", null),
				workout(WorkoutType.RUN, "2026-05-21T12:00:00Z", 5000)));

		assertThat(service.days(null)).containsExactly(
				new TrainingDay(LocalDate.parse("2026-05-21"), WorkoutType.RUN, 1, 1800, 5000),
				new TrainingDay(LocalDate.parse("2026-05-21"), WorkoutType.STRENGTH, 1, 1800, 0));
	}

	@Test
	void 用台灣時間決定是哪一天() {
		// 台灣時間 6 月 1 日 00:30
		when(mapper.findByType(WorkoutType.RUN)).thenReturn(List.of(run("2026-05-31T16:30:00Z", 5000)));

		assertThat(service.days(WorkoutType.RUN)).extracting(TrainingDay::date)
				.containsExactly(LocalDate.parse("2026-06-01"));
	}

	private static Workout run(String startedAt, Integer meters) {
		return workout(WorkoutType.RUN, startedAt, meters);
	}

	private static Workout workout(WorkoutType type, String startedAt, Integer meters) {
		return new Workout(1L, type, Instant.parse(startedAt), 1800, meters, null);
	}
}
