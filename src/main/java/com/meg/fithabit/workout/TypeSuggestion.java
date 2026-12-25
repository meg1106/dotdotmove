package com.meg.fithabit.workout;

import java.time.Instant;
import java.util.Optional;

/**
 * 手錶標成「其他」的運動，依距離猜可能的類型。只是建議，由使用者確認後才修改。
 *
 * @param type 建議的類型
 */
public record TypeSuggestion(Long id, WorkoutType type, Instant startedAt, Integer durationSeconds,
		Integer distanceMeters) {

	/** 泳池常見長度是 25 或 50 公尺，游泳距離會是它的倍數。 */
	private static final int POOL_LENGTH_METERS = 25;

	/** @return 看不出來，或已經有類型時是空的 */
	public static Optional<TypeSuggestion> of(Workout workout) {
		if (workout.type() != WorkoutType.OTHER) {
			return Optional.empty();
		}
		Integer meters = workout.distanceMeters();
		if (meters == null) {
			return Optional.of(suggest(workout, WorkoutType.STRENGTH));
		}
		return meters % POOL_LENGTH_METERS == 0 ? Optional.of(suggest(workout, WorkoutType.SWIM)) : Optional.empty();
	}

	private static TypeSuggestion suggest(Workout workout, WorkoutType type) {
		return new TypeSuggestion(workout.id(), type, workout.startedAt(), workout.durationSeconds(),
				workout.distanceMeters());
	}
}
