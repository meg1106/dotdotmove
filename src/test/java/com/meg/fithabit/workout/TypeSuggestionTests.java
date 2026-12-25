package com.meg.fithabit.workout;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class TypeSuggestionTests {

	@Test
	void 沒有距離時建議健身() {
		assertThat(TypeSuggestion.of(workout(WorkoutType.OTHER, null))).get().extracting(TypeSuggestion::type)
				.isEqualTo(WorkoutType.STRENGTH);
	}

	@ParameterizedTest
	@ValueSource(ints = { 25, 450, 1000 })
	void 距離是泳池來回的倍數時建議游泳(int meters) {
		assertThat(TypeSuggestion.of(workout(WorkoutType.OTHER, meters))).get().extracting(TypeSuggestion::type)
				.isEqualTo(WorkoutType.SWIM);
	}

	@ParameterizedTest
	@ValueSource(ints = { 2, 165, 3048 })
	void 看不出來時不建議(int meters) {
		assertThat(TypeSuggestion.of(workout(WorkoutType.OTHER, meters))).isEmpty();
	}

	@Test
	void 已經有類型的不建議() {
		assertThat(TypeSuggestion.of(workout(WorkoutType.RUN, 5000))).isEmpty();
	}

	private static Workout workout(WorkoutType type, Integer meters) {
		return new Workout(1L, type, Instant.parse("2026-01-01T12:00:00Z"), 1800, meters, null);
	}
}
