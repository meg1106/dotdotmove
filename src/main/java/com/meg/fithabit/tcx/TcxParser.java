package com.meg.fithabit.tcx;

import java.io.IOException;
import java.io.InputStream;
import java.time.DateTimeException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.parsers.ParserConfigurationException;

import org.springframework.stereotype.Component;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;
import org.xml.sax.SAXException;

/** 讀取 COROS 匯出的 TCX 檔（一個檔案一次運動）。只取摘要，不讀 GPS 座標。 */
@Component
public class TcxParser {

	public TcxActivity parse(InputStream input) {
		try {
			return toActivity(findActivity(readXml(input)));
		} catch (NumberFormatException | DateTimeException e) {
			throw new TcxParseException("TCX 的數字或時間格式不正確", e);
		}
	}

	private TcxActivity toActivity(Element activity) {
		double seconds = 0;
		double meters = 0;
		double heartBeats = 0;
		double secondsWithHeartRate = 0;

		for (Element lap : children(activity, "Lap")) {
			double lapSeconds = number(lap, "TotalTimeSeconds");
			seconds += lapSeconds;
			meters += number(lap, "DistanceMeters");

			// 每圈長短不同，心率要按時間加權，不能直接平均
			double lapHeartRate = lapHeartRate(lap);
			if (lapHeartRate > 0) {
				heartBeats += lapHeartRate * lapSeconds;
				secondsWithHeartRate += lapSeconds;
			}
		}

		Integer averageHeartRate = secondsWithHeartRate > 0
				? (int) Math.round(heartBeats / secondsWithHeartRate)
				: null;
		return new TcxActivity(TcxSport.from(activity.getAttribute("Sport")), Instant.parse(text(activity, "Id")),
				Math.round(seconds), Math.round(meters), averageHeartRate);
	}

	private double lapHeartRate(Element lap) {
		List<Element> heartRates = children(lap, "AverageHeartRateBpm");
		return heartRates.isEmpty() ? 0 : number(heartRates.getFirst(), "Value");
	}

	private Document readXml(InputStream input) {
		try {
			DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
			factory.setNamespaceAware(true);
			// 檔案來自外部，禁止 DOCTYPE 以避免 XXE 攻擊
			factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
			var builder = factory.newDocumentBuilder();
			builder.setErrorHandler(null);
			return builder.parse(input);
		} catch (SAXException | IOException | ParserConfigurationException e) {
			throw new TcxParseException("無法讀取 TCX 檔", e);
		}
	}

	private Element findActivity(Document document) {
		NodeList activities = document.getElementsByTagNameNS("*", "Activity");
		if (activities.getLength() != 1) {
			throw new TcxParseException("預期 1 個 Activity，實際有 " + activities.getLength() + " 個");
		}
		return (Element) activities.item(0);
	}

	/** 欄位不存在或空白時回傳 0。COROS 的檔案確實會出現空白欄位。 */
	private double number(Element parent, String name) {
		String value = text(parent, name);
		return value.isEmpty() ? 0 : Double.parseDouble(value);
	}

	private String text(Element parent, String name) {
		List<Element> found = children(parent, name);
		return found.isEmpty() ? "" : found.getFirst().getTextContent().strip();
	}

	/** 只找直接子元素，避免把 Trackpoint 裡同名的 DistanceMeters 也算進來。 */
	private List<Element> children(Element parent, String name) {
		List<Element> result = new ArrayList<>();
		for (Node node = parent.getFirstChild(); node != null; node = node.getNextSibling()) {
			if (node instanceof Element element && name.equals(element.getLocalName())) {
				result.add(element);
			}
		}
		return result;
	}
}
