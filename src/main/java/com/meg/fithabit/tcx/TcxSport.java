package com.meg.fithabit.tcx;

/** TCX 檔能分辨的運動種類。游泳、健身在 COROS 匯出檔裡都是 OTHER。 */
public enum TcxSport {
	RUNNING, BIKING, OTHER;

	static TcxSport from(String value) {
		return switch (value) {
			case "Running" -> RUNNING;
			case "Biking" -> BIKING;
			default -> OTHER;
		};
	}
}
