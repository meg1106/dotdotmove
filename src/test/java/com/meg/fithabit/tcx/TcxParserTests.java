package com.meg.fithabit.tcx;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;

import org.junit.jupiter.api.Test;

/** 全部使用假資料，不放真實的 TCX 檔。 */
class TcxParserTests {

	private final TcxParser parser = new TcxParser();

	@Test
	void 加總每一圈的距離和時間() {
		TcxActivity activity = parse("Running", lap("300", "1000", "140") + lap("200", "500", "150"));

		assertThat(activity.sport()).isEqualTo(TcxSport.RUNNING);
		assertThat(activity.startedAt()).isEqualTo(Instant.parse("2026-01-01T12:00:00Z"));
		assertThat(activity.durationSeconds()).isEqualTo(500);
		assertThat(activity.distanceMeters()).isEqualTo(1500);
	}

	@Test
	void 平均心率按每圈時間加權() {
		// 直接平均是 150；加權是 (120*900 + 180*100) / 1000 = 126
		TcxActivity activity = parse("Running", lap("900", "2000", "120") + lap("100", "400", "180"));

		assertThat(activity.averageHeartRate()).isEqualTo(126);
	}

	@Test
	void 沒有心率的圈不影響平均() {
		TcxActivity activity = parse("Running", lap("300", "1000", "140") + lap("300", "1000", null));

		assertThat(activity.averageHeartRate()).isEqualTo(140);
	}

	@Test
	void 完全沒有心率時是null() {
		assertThat(parse("Running", lap("300", "1000", null)).averageHeartRate()).isNull();
	}

	@Test
	void 空白的距離當成零() {
		assertThat(parse("Other", lap("300", "", "100")).distanceMeters()).isZero();
	}

	@Test
	void 不是XML就丟出例外() {
		assertThatThrownBy(() -> parseXml("not xml")).isInstanceOf(TcxParseException.class);
	}

	@Test
	void 時間格式錯誤就丟出例外() {
		assertThatThrownBy(() -> parseXml(tcx("Running", "昨天", lap("300", "1000", "140"))))
				.isInstanceOf(TcxParseException.class);
	}

	@Test
	void 拒絕含有DOCTYPE的檔案() {
		String xml = "<!DOCTYPE x [<!ENTITY e \"1\">]>" + tcx("Running", "2026-01-01T12:00:00Z", "");

		assertThatThrownBy(() -> parseXml(xml)).isInstanceOf(TcxParseException.class);
	}

	private TcxActivity parse(String sport, String laps) {
		return parseXml(tcx(sport, "2026-01-01T12:00:00Z", laps));
	}

	private TcxActivity parseXml(String xml) {
		return parser.parse(new ByteArrayInputStream(xml.getBytes(StandardCharsets.UTF_8)));
	}

	private static String tcx(String sport, String id, String laps) {
		return """
				<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
				<Activities><Activity Sport="%s"><Id>%s</Id>%s</Activity></Activities>
				</TrainingCenterDatabase>""".formatted(sport, id, laps);
	}

	/** 軌跡點故意放很大的距離，用來確認程式只加總圈的距離。 */
	private static String lap(String seconds, String meters, String heartRate) {
		String heart = heartRate == null ? ""
				: "<AverageHeartRateBpm><Value>" + heartRate + "</Value></AverageHeartRateBpm>";
		return "<Lap><TotalTimeSeconds>" + seconds + "</TotalTimeSeconds><DistanceMeters>" + meters
				+ "</DistanceMeters>" + heart
				+ "<Track><Trackpoint><DistanceMeters>99999</DistanceMeters></Trackpoint></Track></Lap>";
	}
}
