package com.meg.fithabit.workout;

import java.time.Instant;
import java.util.List;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface WorkoutMapper {

	/** @return 新增的筆數；同一個開始時間已存在時是 0 */
	@Insert("""
			INSERT INTO workout (type, started_at, duration_seconds, distance_meters, avg_heart_rate)
			VALUES (#{type}, #{startedAt}, #{durationSeconds}, #{distanceMeters}, #{avgHeartRate})
			ON CONFLICT (started_at) DO NOTHING
			""")
	int insertIfAbsent(Workout workout);

	/** 查詢 from（含）到 to（不含）之間開始的運動，由舊到新。 */
	@Select("""
			SELECT id, type, started_at, duration_seconds, distance_meters, avg_heart_rate
			FROM workout
			WHERE started_at >= #{from} AND started_at < #{to}
			ORDER BY started_at
			""")
	List<Workout> findStartedBetween(Instant from, Instant to);
}
