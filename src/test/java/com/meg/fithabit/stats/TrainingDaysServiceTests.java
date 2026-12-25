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
	void 同一天練兩次合成一天並由舊到新() {
		when(mapper.findByType(WorkoutType.STRENGTH)).thenReturn(List.of(gym("2026-05-21T14:00:00Z"),
				gym("2026-05-21T12:00:00Z"), gym("2026-05-10T08:00:00Z")));

		assertThat(service.days(WorkoutType.STRENGTH)).containsExactly(
				new TrainingDay(LocalDate.parse("2026-05-10"), 1, 1800),
				new TrainingDay(LocalDate.parse("2026-05-21"), 2, 3600));
	}

	@Test
	void 用台灣時間決定是哪一天() {
		// 台灣時間 6 月 1 日 00:30
		when(mapper.findByType(WorkoutType.STRENGTH)).thenReturn(List.of(gym("2026-05-31T16:30:00Z")));

		assertThat(service.days(WorkoutType.STRENGTH)).extracting(TrainingDay::date)
				.containsExactly(LocalDate.parse("2026-06-01"));
	}

	private static Workout gym(String startedAt) {
		return new Workout(1L, WorkoutType.STRENGTH, Instant.parse(startedAt), 1800, null, null);
	}
}
