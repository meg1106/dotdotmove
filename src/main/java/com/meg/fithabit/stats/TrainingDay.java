package com.meg.fithabit.stats;

import java.time.LocalDate;

/**
 * 有運動的一天。
 *
 * @param date            台灣日期
 * @param sessions        這天練了幾次
 * @param durationSeconds 這天的總時長（秒）
 */
public record TrainingDay(LocalDate date, int sessions, long durationSeconds) {
}
