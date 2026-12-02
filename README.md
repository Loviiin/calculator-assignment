# Calculator

A React calculator backed by a Go REST API. It supports addition, subtraction, multiplication, division, exponentiation, square root, and percentage with negative numbers, decimals, and zero.

## Run locally

Install Go 1.23 or newer and Node.js 22.12 or newer with npm. Run the following commands in two terminals from the repository root.

**Backend**

~~~sh
cd backend
go run ./cmd/calculator
~~~

The API listens on `127.0.0.1:8080` by default.

**Frontend**

~~~sh
cd frontend
npm ci
npm run dev
~~~

Open [the calculator](http://localhost:5173). Vite proxies requests from `/api` to the Go service. Press Enter or select Calculate to submit. To try the production build locally, keep Go running and use `npm run build` followed by `npm run preview`. For deployment, serve `frontend/dist` and proxy `/api` to Go on the same origin.

## REST API

`POST /api/calculate` accepts `add`, `subtract`, `multiply`, `divide`, `power`, `sqrt`, and `percent`.

- `add`, `subtract`, `multiply`, `divide`: supply two JSON numbers in order (`[a, b]`).
- `power`: supply `[base, exponent]` to compute `base ^ exponent` (`0 ^ 0 = 1`; zero to a negative power and negative bases with non-integer exponents are rejected).
- `sqrt`: supply one non-negative JSON number (`[a]`), such as `{"operation":"sqrt","operands":[9]}`.
- `percent`: supply `[percent, base]` to compute `percent%` of `base` (`(percent * base) / 100`).

A successful request returns HTTP 200 with `{"result":5}` and includes `Access-Control-Allow-Origin: *`. `OPTIONS /api/calculate` responds with HTTP 204 for CORS preflight requests.

~~~sh
curl -i --json '{"operation":"divide","operands":[10,2]}' http://127.0.0.1:8080/api/calculate
~~~

An invalid request returns HTTP 400 with an `error` string. This example returns `{"error":"division by zero is undefined"}`.

~~~sh
curl -i --json '{"operation":"divide","operands":[10,0]}' http://127.0.0.1:8080/api/calculate
~~~

Use `Invoke-RestMethod` to send the same request from PowerShell.

~~~powershell
Invoke-RestMethod -Uri http://127.0.0.1:8080/api/calculate -Method Post -ContentType 'application/json' -Body '{"operation":"divide","operands":[10,2]}'
~~~

## Tests and coverage

Run the frontend checks from `frontend/`. The HTML report is `frontend/coverage/index.html`.

~~~sh
npm ci
npm test
npm run coverage
npm run build
~~~

Run the backend checks from `backend/`. The last command generates `backend/coverage.html`.

~~~sh
go test ./...
go vet ./...
go test '-coverprofile=coverage.out' ./...
go tool cover '-func=coverage.out'
go tool cover '-html=coverage.out' -o coverage.html
~~~

| Scope | Statement coverage | Branch coverage |
| --- | ---: | ---: |
| React component and API client | 98.43% | 93.93% |
| Go backend, including the server entry point | 92.2% | — |
| Go arithmetic and HTTP handler packages | 100% | — |

## Design decisions

- The API performs every calculation. React validates input early, disables the second operand field when `sqrt` is selected, sends a single typed request, and displays the returned result or error.
- The Go service separates the arithmetic, HTTP handler, and server startup. It uses the standard library and keeps no persistent state.
- `/api/calculate` allows cross-origin browser requests (`Access-Control-Allow-Origin: *` and `OPTIONS` preflight).
- The API accepts one JSON object per request with a 4 KiB body limit. It rejects null and nonnumeric operands.
- Arithmetic uses IEEE 754 binary64. Results can show rounding artifacts such as `0.1 + 0.2 = 0.30000000000000004`. The API rejects non-finite inputs and results and normalizes `-0` to `0`. The UI accepts a decimal point and optional scientific notation.
- All four required operations plus the optional `power`, `sqrt`, and `percent` operations are implemented.

The [AI prompts](PROMPTS.md) are included in this repository.
