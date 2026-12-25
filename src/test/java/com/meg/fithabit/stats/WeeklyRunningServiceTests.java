package com.meg.fithabit.stats;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.meg.fithabit.workout.Workout;
import com.meg.fithabit.workout.WorkoutMapper;
import com.meg.fithabit.workout.WorkoutType;

/** 單元測試：假裝今天是 2026-01-28（週三），不連資料庫。 */
class WeeklyRunningServiceTests {

	private static final LocalDate LAST_WEEK = LocalDate.parse("2026-01-19");
	private static final LocalDate THIS_WEEK = LocalDate.parse("2026-01-26");

	private final WorkoutMapper mapper = mock();
	private final WeeklyRunningService service = new WeeklyRunningService(mapper,
			Clock.fixed(Instant.parse("2026-01-28T04:00:00Z"), ZoneOffset.UTC));

	@Test
	void 同一週的跑步加總() {
		given(run("2026-01-26T12:00:00Z", 1800, 5000), run("2026-01-27T12:00:00Z", 1200, 3000));

		assertThat(service.recentWeeks(1)).containsExactly(new WeeklyRunning(THIS_WEEK, 2, 8000, 3000));
	}

	@Test
	void 台灣週一凌晨算新的一週() {
		// 台灣時間：週日 23:59:59 和週一 00:00:00，兩筆的 UTC 日期都是週日
		given(run("2026-01-25T15:59:59Z", 600, 1000), run("2026-01-25T16:00:00Z", 1200, 3000));

		assertThat(service.recentWeeks(2)).containsExactly(new WeeklyRunning(LAST_WEEK, 1, 1000, 600),
				new WeeklyRunning(THIS_WEEK, 1, 3000, 1200));
	}

	@Test
	void 沒有跑步的週顯示零() {
		given();

		assertThat(service.recentWeeks(2)).containsExactly(new WeeklyRunning(LAST_WEEK, 0, 0, 0),
				new WeeklyRunning(THIS_WEEK, 0, 0, 0));
	}

	@Test
	void 只算跑步() {
		given(new Workout(1L, WorkoutType.BIKE, Instant.parse("2026-01-26T12:00:00Z"), 3600, 20000, null));

		assertThat(service.recentWeeks(1)).containsExactly(new WeeklyRunning(THIS_WEEK, 0, 0, 0));
	}

	@Test
	void 查詢範圍從第一週週一到下週一() {
		given();

		service.recentWeeks(2);

		verify(mapper).findStartedBetween(Instant.parse("2026-01-18T16:00:00Z"), Instant.parse("2026-02-01T16:00:00Z"));
	}

	private void given(Workout... workouts) {
		when(mapper.findStartedBetween(any(), any())).thenReturn(List.of(workouts));
	}

	private static Workout run(String startedAt, int seconds, int meters) {
		return new Workout(1L, WorkoutType.RUN, Instant.parse(startedAt), seconds, meters, null);
	}
}
