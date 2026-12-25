package com.meg.fithabit.workout;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;

import org.junit.jupiter.api.Test;

import com.meg.fithabit.tcx.TcxActivity;
import com.meg.fithabit.tcx.TcxSport;

class WorkoutTests {

	private static final Instant START = Instant.parse("2026-01-01T12:00:00Z");

	@Test
	void 跑步檔轉成跑步紀錄() {
		Workout workout = Workout.from(new TcxActivity(TcxSport.RUNNING, START, 1800, 5000, 150));

		assertThat(workout).isEqualTo(new Workout(null, WorkoutType.RUN, START, 1800, 5000, 150));
	}

	@Test
	void 沒有距離時存成空白而不是零() {
		Workout workout = Workout.from(new TcxActivity(TcxSport.OTHER, START, 1800, 0, null));

		assertThat(workout).isEqualTo(new Workout(null, WorkoutType.OTHER, START, 1800, null, null));
	}
}
