package com.meg.fithabit.stats;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.springframework.stereotype.Service;

import com.meg.fithabit.workout.Workout;
import com.meg.fithabit.workout.WorkoutMapper;
import com.meg.fithabit.workout.WorkoutType;

@Service
public class WeeklyRunningService {

	private static final ZoneId TAIPEI = ZoneId.of("Asia/Taipei");

	private final WorkoutMapper mapper;
	private final Clock clock;

	public WeeklyRunningService(WorkoutMapper mapper, Clock clock) {
		this.mapper = mapper;
		this.clock = clock;
	}

	/** 最近幾週的跑量，包含本週，由舊到新。沒有跑步的週也會列出，數字是 0。 */
	public List<WeeklyRunning> recentWeeks(int weeks) {
		LocalDate thisWeek = weekStart(clock.instant());
		LocalDate firstWeek = thisWeek.minusWeeks(weeks - 1L);

		Map<LocalDate, List<Workout>> runsByWeek = mapper
				.findStartedBetween(startOfDay(firstWeek), startOfDay(thisWeek.plusWeeks(1)))
				.stream()
				.filter(workout -> workout.type() == WorkoutType.RUN)
				.collect(Collectors.groupingBy(workout -> weekStart(workout.startedAt())));

		return Stream.iterate(firstWeek, week -> week.plusWeeks(1))
				.limit(weeks)
				.map(week -> summarize(week, runsByWeek.getOrDefault(week, List.of())))
				.toList();
	}

	private static WeeklyRunning summarize(LocalDate week, List<Workout> runs) {
		long meters = runs.stream().filter(run -> run.distanceMeters() != null).mapToLong(Workout::distanceMeters).sum();
		long seconds = runs.stream().mapToLong(Workout::durationSeconds).sum();
		return new WeeklyRunning(week, runs.size(), meters, seconds);
	}

	/** 先換成台灣日期再找週一，否則週一凌晨的跑步會算進上一週。 */
	private static LocalDate weekStart(Instant time) {
		return time.atZone(TAIPEI).toLocalDate().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
	}

	private static Instant startOfDay(LocalDate date) {
		return date.atStartOfDay(TAIPEI).toInstant();
	}
}
