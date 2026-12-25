package com.meg.fithabit.imports;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.meg.fithabit.imports.ImportResult.Failed;
import com.meg.fithabit.imports.ImportResult.Skipped;
import com.meg.fithabit.tcx.TcxActivity;
import com.meg.fithabit.tcx.TcxParseException;
import com.meg.fithabit.tcx.TcxParser;
import com.meg.fithabit.workout.Workout;
import com.meg.fithabit.workout.WorkoutMapper;

@Service
public class ImportService {

	private final TcxFileReader reader;
	private final TcxParser parser;
	private final WorkoutMapper mapper;

	public ImportService(TcxFileReader reader, TcxParser parser, WorkoutMapper mapper) {
		this.reader = reader;
		this.parser = parser;
		this.mapper = mapper;
	}

	/** 個別 TCX 讀不懂時記錄下來並繼續；整個檔案有問題時全部不存。 */
	@Transactional
	public ImportResult importFile(String fileName, InputStream input) {
		Summary summary = new Summary();
		reader.read(fileName, input, (name, content) -> importOne(name, content, summary));
		if (summary.isEmpty()) {
			throw new ImportFileException("檔案裡沒有 TCX");
		}
		return summary.toResult();
	}

	private void importOne(String fileName, byte[] content, Summary summary) {
		Workout workout;
		try {
			TcxActivity activity = parser.parse(new ByteArrayInputStream(content));
			if (activity.isTooShort()) {
				summary.skipped.add(new Skipped(fileName, activity.startedAt(), activity.durationSeconds(),
						activity.distanceMeters()));
				return;
			}
			workout = Workout.from(activity);
		} catch (TcxParseException | ArithmeticException e) {
			summary.failed.add(new Failed(fileName, e.getMessage()));
			return;
		}

		if (mapper.insertIfAbsent(workout) == 1) {
			summary.inserted++;
		} else {
			summary.duplicated++;
		}
	}

	private static class Summary {

		private int inserted;
		private int duplicated;
		private final List<Skipped> skipped = new ArrayList<>();
		private final List<Failed> failed = new ArrayList<>();

		boolean isEmpty() {
			return inserted + duplicated + skipped.size() + failed.size() == 0;
		}

		ImportResult toResult() {
			return new ImportResult(inserted, duplicated, List.copyOf(skipped), List.copyOf(failed));
		}
	}
}
