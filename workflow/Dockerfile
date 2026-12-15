# Build from the repository root:
#   docker build -f workflow/Dockerfile -t opal-cre-runner .
# Multi-arch build:
#   docker buildx build --platform linux/arm64,linux/amd64 -f workflow/Dockerfile -t opal-cre-runner .

FROM golang:1.25-bookworm AS builder

ENV GOTOOLCHAIN=auto
WORKDIR /src

COPY cre-cli/go.mod cre-cli/go.sum ./
RUN go mod download

COPY cre-cli/ ./
RUN go build -o /out/cre .

FROM oven/bun:1.3.14-slim

RUN apt-get update \
	&& apt-get install -y --no-install-recommends ca-certificates curl \
	&& rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /out/cre /app/cre-cli/cre
COPY anchor/idls/opal.json /app/anchor/idls/opal.json
COPY workflow/project.yaml workflow/secrets.yaml /app/workflow/
COPY workflow/contracts /app/workflow/contracts
COPY workflow/answer-question/package.json workflow/answer-question/bun.lock /app/workflow/answer-question/

WORKDIR /app/workflow/answer-question
RUN bun install --frozen-lockfile

COPY workflow/answer-question/*.ts workflow/answer-question/*.json workflow/answer-question/*.yaml /app/workflow/answer-question/
COPY workflow/answer-question/devnet /app/workflow/answer-question/devnet
COPY workflow/answer-question/generated /app/workflow/answer-question/generated
COPY workflow/answer-question/opal-client /app/workflow/answer-question/opal-client

ENV HEALTH_PORT=8080
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
	CMD port=$(printf '%s' "${HEALTH_PORT:-}" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//') && curl -fsS "http://127.0.0.1:${port:-8080}/health" || exit 1

CMD ["bun", "devnet/runner.ts"]
