# 第一階段：建置網頁
FROM node:26-alpine AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY frontend .
RUN npm run build

# 第二階段：用 JDK 編譯，並把網頁一起包進 jar。測試由 GitHub Actions 負責，這裡不重跑
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
# 先下載套件，只改程式碼時就不用重新下載
RUN ./mvnw -B -ntp dependency:go-offline
COPY src src
COPY --from=web /web/dist src/main/resources/static
RUN ./mvnw -B -ntp package -DskipTests && cp target/fithabit-*.jar app.jar

# 第三階段：只留執行需要的 JRE 和 jar，映像檔比較小
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --no-create-home fithabit
COPY --from=build /app/app.jar app.jar
USER fithabit
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
