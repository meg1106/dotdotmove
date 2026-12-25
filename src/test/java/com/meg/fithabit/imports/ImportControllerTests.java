package com.meg.fithabit.imports;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.meg.fithabit.TestcontainersConfiguration;
import com.meg.fithabit.workout.WorkoutMapper;

/** 整合測試：從上傳檔案一路測到資料庫，全部使用假資料。 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ImportControllerTests {

	private static final byte[] RUN = tcx("2026-01-01T12:00:00Z", 1800, 5000);
	private static final byte[] ANOTHER_RUN = tcx("2026-01-02T12:00:00Z", 1800, 5000);
	private static final byte[] TOO_SHORT = tcx("2026-01-03T12:00:00Z", 10, 10);

	@Autowired
	private MockMvc mvc;

	@Autowired
	private WorkoutMapper mapper;

	@Test
	void 上傳單一TCX() throws Exception {
		upload("run.tcx", RUN).andExpect(status().isOk()).andExpect(jsonPath("$.inserted").value(1));

		assertThat(savedCount()).isEqualTo(1);
	}

	@Test
	void 重複上傳不會多存() throws Exception {
		upload("run.tcx", RUN);

		upload("run.tcx", RUN).andExpect(jsonPath("$.inserted").value(0)).andExpect(jsonPath("$.duplicated").value(1));

		assertThat(savedCount()).isEqualTo(1);
	}

	@Test
	void zip裡讀不懂的檔案不影響其他檔案() throws Exception {
		byte[] zip = zip(Map.of("a.tcx", RUN, "short.tcx", TOO_SHORT, "bad.tcx", bytes("not xml"), "readme.txt",
				bytes("忽略")));

		upload("export.zip", zip).andExpect(status().isOk())
				.andExpect(jsonPath("$.inserted").value(1))
				.andExpect(jsonPath("$.skipped.length()").value(1))
				.andExpect(jsonPath("$.skipped[0].fileName").value("short.tcx"))
				.andExpect(jsonPath("$.failed.length()").value(1))
				.andExpect(jsonPath("$.failed[0].fileName").value("bad.tcx"));

		assertThat(savedCount()).isEqualTo(1);
	}

	@Test
	void zip裡的zip也會讀() throws Exception {
		byte[] zip = zip(Map.of("a.tcx", RUN, "multi.zip", zip(Map.of("b.tcx", ANOTHER_RUN))));

		upload("export.zip", zip).andExpect(jsonPath("$.inserted").value(2));
	}

	@Test
	void 不支援的檔案回400() throws Exception {
		upload("run.fit", RUN).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("只支援 .tcx 或 .zip 檔"));
	}

	@Test
	void 沒有TCX的zip回400() throws Exception {
		upload("export.zip", zip(Map.of("readme.txt", bytes("hi")))).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("檔案裡沒有 TCX"));
	}

	@Test
	void 解開後太大的檔案回400() throws Exception {
		upload("bomb.zip", zip(Map.of("big.tcx", new byte[21 * 1024 * 1024]))).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("檔案太大"));
	}

	private ResultActions upload(String fileName, byte[] content) throws Exception {
		return mvc.perform(multipart("/api/imports").file(new MockMultipartFile("file", fileName, null, content)));
	}

	private int savedCount() {
		return mapper.findStartedBetween(Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2027-01-01T00:00:00Z"))
				.size();
	}

	private static byte[] tcx(String startedAt, int seconds, int meters) {
		return bytes("""
				<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
				<Activities><Activity Sport="Running"><Id>%s</Id><Lap>
				<TotalTimeSeconds>%d</TotalTimeSeconds><DistanceMeters>%d</DistanceMeters>
				</Lap></Activity></Activities></TrainingCenterDatabase>""".formatted(startedAt, seconds, meters));
	}

	private static byte[] zip(Map<String, byte[]> files) throws IOException {
		ByteArrayOutputStream output = new ByteArrayOutputStream();
		try (ZipOutputStream zip = new ZipOutputStream(output)) {
			for (Map.Entry<String, byte[]> file : files.entrySet()) {
				zip.putNextEntry(new ZipEntry(file.getKey()));
				zip.write(file.getValue());
				zip.closeEntry();
			}
		}
		return output.toByteArray();
	}

	private static byte[] bytes(String text) {
		return text.getBytes(StandardCharsets.UTF_8);
	}
}
