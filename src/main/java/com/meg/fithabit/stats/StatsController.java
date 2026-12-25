package com.meg.fithabit.stats;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class StatsController {

	private static final int MAX_WEEKS = 104;

	private final WeeklyRunningService service;

	public StatsController(WeeklyRunningService service) {
		this.service = service;
	}

	@GetMapping("/api/stats/weekly-running")
	public List<WeeklyRunning> weeklyRunning(@RequestParam(defaultValue = "12") int weeks) {
		if (weeks < 1 || weeks > MAX_WEEKS) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "weeks 要在 1 到 " + MAX_WEEKS + " 之間");
		}
		return service.recentWeeks(weeks);
	}
}
