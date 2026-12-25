package com.meg.fithabit.tcx;

/** 檔案不是可讀取的 TCX。 */
public class TcxParseException extends RuntimeException {

	public TcxParseException(String message) {
		super(message);
	}

	public TcxParseException(String message, Throwable cause) {
		super(message, cause);
	}
}
