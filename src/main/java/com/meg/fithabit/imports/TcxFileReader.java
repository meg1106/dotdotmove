package com.meg.fithabit.imports;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;
import java.util.function.BiConsumer;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import org.springframework.stereotype.Component;

/**
 * 從上傳的檔案取出每個 TCX。支援單一 TCX、zip，以及 zip 裡再包一層 zip（COROS 的多項運動）。
 * 全程在記憶體處理，不寫入硬碟。
 */
@Component
public class TcxFileReader {

	private static final int MAX_ENTRY_BYTES = 20 * 1024 * 1024;
	private static final long MAX_TOTAL_BYTES = 500L * 1024 * 1024;
	private static final int MAX_ENTRIES = 5000;

	/** 每讀到一個 TCX 就呼叫 action，參數是檔名和內容。 */
	public void read(String fileName, InputStream input, BiConsumer<String, byte[]> action) {
		try {
			if (hasExtension(fileName, ".tcx")) {
				action.accept(fileName, readLimited(input));
			} else if (hasExtension(fileName, ".zip")) {
				readZip(input, action, new Usage(), true);
			} else {
				throw new ImportFileException("只支援 .tcx 或 .zip 檔");
			}
		} catch (IOException e) {
			throw new ImportFileException("檔案損壞，無法讀取", e);
		}
	}

	private void readZip(InputStream input, BiConsumer<String, byte[]> action, Usage usage, boolean allowNestedZip)
			throws IOException {
		ZipInputStream zip = new ZipInputStream(input);
		for (ZipEntry entry = zip.getNextEntry(); entry != null; entry = zip.getNextEntry()) {
			if (entry.isDirectory()) {
				continue;
			}
			byte[] content = readLimited(zip);
			usage.add(content.length);
			if (hasExtension(entry.getName(), ".tcx")) {
				action.accept(entry.getName(), content);
			} else if (allowNestedZip && hasExtension(entry.getName(), ".zip")) {
				readZip(new ByteArrayInputStream(content), action, usage, false);
			}
		}
	}

	private byte[] readLimited(InputStream input) throws IOException {
		byte[] content = input.readNBytes(MAX_ENTRY_BYTES + 1);
		if (content.length > MAX_ENTRY_BYTES) {
			throw new ImportFileException("檔案太大");
		}
		return content;
	}

	private static boolean hasExtension(String fileName, String extension) {
		return fileName != null && fileName.toLowerCase(Locale.ROOT).endsWith(extension);
	}

	/** 累計解壓縮後的用量，避免很小的 zip 解開後塞滿記憶體（zip bomb）。 */
	private static class Usage {

		private long bytes;
		private int entries;

		void add(int size) {
			bytes += size;
			entries++;
			if (bytes > MAX_TOTAL_BYTES || entries > MAX_ENTRIES) {
				throw new ImportFileException("壓縮檔解開後太大");
			}
		}
	}
}
