package com.meg.fithabit.workout;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class WorkoutService {

	private final WorkoutMapper mapper;

	public WorkoutService(WorkoutMapper mapper) {
		this.mapper = mapper;
	}

	/** @param type null 表示全部類型 */
	public List<Workout> find(WorkoutType type) {
		return mapper.findByType(type);
	}

	public List<TypeSuggestion> suggestTypes() {
		return mapper.findByType(WorkoutType.OTHER).stream().map(TypeSuggestion::of).flatMap(Optional::stream).toList();
	}

	/** 全部成功才會存；其中一筆有問題時全部不改。 */
	@Transactional
	public int changeTypes(List<TypeChange> changes) {
		for (TypeChange change : changes) {
			if (change == null || change.id() == null || change.type() == null) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "每一筆都要有 id 和 type");
			}
			if (mapper.updateType(change.id(), change.type()) == 0) {
				throw new ResponseStatusException(HttpStatus.NOT_FOUND, "找不到編號 " + change.id() + " 的紀錄");
			}
		}
		return changes.size();
	}
}
