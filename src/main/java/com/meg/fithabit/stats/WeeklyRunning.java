package com.meg.fithabit.stats;

import java.time.LocalDate;

/**
 * 一週的跑量。
 *
 * @param weekStart 那一週的週一（台灣時間）
 */
public record WeeklyRunning(LocalDate weekStart, int runs, long distanceMeters, long durationSeconds) {
}
