package com.meg.fithabit.stats;

import java.time.LocalDate;

import com.meg.fithabit.workout.WorkoutType;

/**
 * 某一天做的某一類運動。
 *
 * @param date            台灣日期
 * @param sessions        這天做了幾次
 * @param durationSeconds 總時長（秒）
 * @param distanceMeters  總距離（公尺），沒有距離時是 0
 */
public record TrainingDay(LocalDate date, WorkoutType type, int sessions, long durationSeconds, long distanceMeters) {
}
