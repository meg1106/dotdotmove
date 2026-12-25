package com.meg.fithabit.stats;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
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

	/**
	 * 有運動的日子（台灣時間），由舊到新。同一天同一類型會合成一筆。
	 *
	 * @param type null 表示全部類型
	 */
	public List<TrainingDay> days(WorkoutType type) {
		return mapper.findByType(type).stream()
				.collect(Collectors.groupingBy(Key::of, TreeMap::new, Collectors.toList()))
				.entrySet().stream()
				.map(day -> summarize(day.getKey(), day.getValue()))
				.toList();
	}

	private static TrainingDay summarize(Key key, List<Workout> workouts) {
		long seconds = workouts.stream().mapToLong(Workout::durationSeconds).sum();
		long meters = workouts.stream().filter(workout -> workout.distanceMeters() != null)
				.mapToLong(Workout::distanceMeters).sum();
		return new TrainingDay(key.date(), key.type(), workouts.size(), seconds, meters);
	}

	private record Key(LocalDate date, WorkoutType type) implements Comparable<Key> {

		private static final Comparator<Key> ORDER = Comparator.comparing(Key::date).thenComparing(Key::type);

		static Key of(Workout workout) {
			return new Key(workout.startedAt().atZone(TAIPEI).toLocalDate(), workout.type());
		}

		@Override
		public int compareTo(Key other) {
			return ORDER.compare(this, other);
		}
	}
}
