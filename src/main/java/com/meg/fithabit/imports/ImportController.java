package com.meg.fithabit.imports;

import java.io.IOException;
import java.io.InputStream;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class ImportController {

	private final ImportService service;

	public ImportController(ImportService service) {
		this.service = service;
	}

	@PostMapping("/api/imports")
	public ImportResult importFile(@RequestParam MultipartFile file) throws IOException {
		try (InputStream input = file.getInputStream()) {
			return service.importFile(file.getOriginalFilename(), input);
		}
	}

	@ExceptionHandler
	ProblemDetail handle(ImportFileException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, e.getMessage());
	}
}
