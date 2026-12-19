FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src/main src/main
RUN mvn -B -ntp -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN mkdir uploads && chown 10001:10001 uploads
COPY --from=build /build/target/IBNextStep-1.0.0.jar app.jar
USER 10001:10001
ENTRYPOINT ["java","-XX:TieredStopAtLevel=1","-XX:+UseSerialGC","-jar","app.jar"]
