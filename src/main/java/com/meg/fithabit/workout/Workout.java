package com.meg.fithabit.workout;

import java.time.Instant;

import com.meg.fithabit.tcx.TcxActivity;

/**
 * 一次運動，對應資料表 workout。
 *
 * @param id             存進資料庫前是 null
 * @param distanceMeters 沒有距離時是 null，例如健身
 * @param avgHeartRate   沒有心率時是 null
 */
public record Workout(Long id, WorkoutType type, Instant startedAt, Integer durationSeconds, Integer distanceMeters,
		Integer avgHeartRate) {

	public static Workout from(TcxActivity activity) {
		WorkoutType type = switch (activity.sport()) {
			case RUNNING -> WorkoutType.RUN;
			case BIKING -> WorkoutType.BIKE;
			case OTHER -> WorkoutType.OTHER;
		};
		int meters = Math.toIntExact(activity.distanceMeters());
		return new Workout(null, type, activity.startedAt(), Math.toIntExact(activity.durationSeconds()),
				meters == 0 ? null : meters, activity.averageHeartRate());
	}
}
