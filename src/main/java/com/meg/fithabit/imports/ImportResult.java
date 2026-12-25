package com.meg.fithabit.imports;

import java.time.Instant;
import java.util.List;

/**
 * 匯入結果。
 *
 * @param inserted   新增幾筆
 * @param duplicated 已經匯入過的有幾筆
 * @param skipped    像誤按而略過的紀錄
 * @param failed     讀不懂的檔案
 */
public record ImportResult(int inserted, int duplicated, List<Skipped> skipped, List<Failed> failed) {

	public record Skipped(String fileName, Instant startedAt, long durationSeconds, long distanceMeters) {
	}

	public record Failed(String fileName, String reason) {
	}
}
