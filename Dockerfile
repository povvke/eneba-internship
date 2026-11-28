# One container: the Go API also serves the built React frontend.

FROM node:24-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM golang:1.26-alpine AS backend
WORKDIR /app/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /server .

FROM gcr.io/distroless/static-debian12
COPY --from=backend /server /server
COPY --from=frontend /app/frontend/dist /static
ENV STATIC_DIR=/static PORT=8080
EXPOSE 8080
USER nonroot
ENTRYPOINT ["/server"]
