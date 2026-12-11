FROM golang:1.27-alpine

WORKDIR /app

COPY go.mod go.sum ./

RUN go mod download

COPY . .

RUN go build -trimpath -o /app/backend .

EXPOSE 8080

CMD ["/app/backend"]
