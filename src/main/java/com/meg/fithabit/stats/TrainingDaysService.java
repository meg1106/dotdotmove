package com.meg.fithabit.stats;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.TreeMap;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.meg.fithabit.workout.Workout;
import com.meg.fithabit.workout.WorkoutMapper;
import com.meg.fithabit.workout.WorkoutType;

@Service
public class TrainingDaysService {

	private static final ZoneId TAIPEI = ZoneId.of("Asia/Taipei");

	private final WorkoutMapper mapper;

	public TrainingDaysService(WorkoutMapper mapper) {
		this.mapper = mapper;
	}

	/** 有做這類運動的日期（台灣時間），由舊到新。同一天練好幾次會合成一天。 */
	public List<TrainingDay> days(WorkoutType type) {
		return mapper.findByType(type).stream()
				.collect(Collectors.groupingBy(workout -> workout.startedAt().atZone(TAIPEI).toLocalDate(), TreeMap::new,
						Collectors.toList()))
				.entrySet().stream()
				.map(day -> summarize(day.getKey(), day.getValue()))
				.toList();
	}

	private static TrainingDay summarize(LocalDate date, List<Workout> workouts) {
		return new TrainingDay(date, workouts.size(), workouts.stream().mapToLong(Workout::durationSeconds).sum());
	}
}
