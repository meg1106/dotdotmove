package com.meg.fithabit.tcx;

import java.time.Instant;

/**
 * 一個 TCX 檔的摘要，已把各圈加總。
 *
 * @param startedAt        開始時間（UTC）
 * @param averageHeartRate 平均心率，沒有心率資料時是 null
 */
public record TcxActivity(TcxSport sport, Instant startedAt, long durationSeconds, long distanceMeters,
		Integer averageHeartRate) {

	private static final long MIN_DURATION_SECONDS = 60;
	private static final long MIN_DISTANCE_METERS = 100;

	/** 是否像誤按的紀錄。距離只檢查跑步和騎車，因為游泳可能只有 50 公尺，健身則沒有距離。 */
	public boolean isTooShort() {
		if (durationSeconds < MIN_DURATION_SECONDS) {
			return true;
		}
		return sport != TcxSport.OTHER && distanceMeters < MIN_DISTANCE_METERS;
	}
}
