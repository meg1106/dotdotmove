package com.meg.fithabit.stats;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import org.springframework.stereotype.Service;

import com.meg.fithabit.workout.WorkoutMapper;
import com.meg.fithabit.workout.WorkoutType;

@Service
public class TrainingDaysService {

	private static final ZoneId TAIPEI = ZoneId.of("Asia/Taipei");

	private final WorkoutMapper mapper;

	public TrainingDaysService(WorkoutMapper mapper) {
		this.mapper = mapper;
	}

	/** 有做這類運動的日期（台灣時間），由舊到新。同一天練好幾次只算一天。 */
	public List<LocalDate> days(WorkoutType type) {
		return mapper.findByType(type).stream()
				.map(workout -> workout.startedAt().atZone(TAIPEI).toLocalDate())
				.distinct()
				.sorted()
				.toList();
	}
}
