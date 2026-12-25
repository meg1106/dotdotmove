package com.meg.fithabit.imports;

/** 上傳的檔案整個不能匯入，例如格式不支援或壓縮檔損壞。 */
public class ImportFileException extends RuntimeException {

	public ImportFileException(String message) {
		super(message);
	}

	public ImportFileException(String message, Throwable cause) {
		super(message, cause);
	}
}
