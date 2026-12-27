FROM scratch
ARG TARGETARCH
COPY --chmod=755 ${TARGETARCH}/app /app
COPY web-dist/ /web/dist/
COPY --chown=65532:65532 data/ /data/
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/app", "-addr", ":8080", "-data", "/data", "-web", "/web/dist"]
