package com.meg.fithabit;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
class TimeConfiguration {

	/** 用注入的時鐘取得現在時間，測試才能固定「今天」是哪一天。 */
	@Bean
	Clock clock() {
		return Clock.systemUTC();
	}
}
