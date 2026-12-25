FROM eclipse-temurin:27-jdk

RUN apt-get update && \
    apt-get install -y --no-install-recommends python3 && \
    rm -rf /var/lib/apt/lists/*

RUN groupadd -r nodeuser && \
    useradd -r -g nodeuser -m nodeuser

RUN mkdir -p /output /input && \
    chown -R nodeuser:nodeuser /output /input

COPY javaRunner/javaRunner.sh /javaRunner.sh

RUN chmod +x /javaRunner.sh

USER nodeuser

ENTRYPOINT ["/javaRunner.sh"]
