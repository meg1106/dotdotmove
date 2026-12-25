package com.meg.fithabit.tcx;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class TcxActivityTests {

	@ParameterizedTest(name = "{0} {1} 秒 {2} 公尺 → 略過={3}")
	@CsvSource({
			"RUNNING, 59, 100, true",
			"RUNNING, 60, 99, true",
			"RUNNING, 60, 100, false",
			"BIKING, 60, 99, true",
			"OTHER, 59, 0, true",
			"OTHER, 180, 50, false",
			"OTHER, 1800, 0, false",
	})
	void 判斷是否為誤按的紀錄(TcxSport sport, long seconds, long meters, boolean expected) {
		TcxActivity activity = new TcxActivity(sport, Instant.EPOCH, seconds, meters, null);

		assertThat(activity.isTooShort()).isEqualTo(expected);
	}
}
