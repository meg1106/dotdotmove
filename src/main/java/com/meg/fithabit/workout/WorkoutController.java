package com.meg.fithabit.workout;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/workouts")
public class WorkoutController {

	private final WorkoutService service;

	public WorkoutController(WorkoutService service) {
		this.service = service;
	}

	@GetMapping
	public List<Workout> list(@RequestParam(required = false) WorkoutType type) {
		return service.find(type);
	}

	@GetMapping("/type-suggestions")
	public List<TypeSuggestion> suggestTypes() {
		return service.suggestTypes();
	}

	/** 建議清單可以直接送進來，多出來的欄位會忽略。 */
	@PatchMapping
	public Updated changeTypes(@RequestBody List<TypeChange> changes) {
		return new Updated(service.changeTypes(changes));
	}

	public record Updated(int updated) {
	}
}
