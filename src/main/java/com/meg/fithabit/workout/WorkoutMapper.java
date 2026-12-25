package com.meg.fithabit.workout;

import java.time.Instant;
import java.util.List;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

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

	/** 由新到舊；type 是 null 時查全部。 */
	@Select("""
			SELECT id, type, started_at, duration_seconds, distance_meters, avg_heart_rate
			FROM workout
			WHERE CAST(#{type,jdbcType=VARCHAR} AS VARCHAR) IS NULL OR type = #{type,jdbcType=VARCHAR}
			ORDER BY started_at DESC
			""")
	List<Workout> findByType(WorkoutType type);

	/** @return 修改的筆數；編號不存在時是 0 */
	@Update("UPDATE workout SET type = #{type} WHERE id = #{id}")
	int updateType(long id, WorkoutType type);
}
