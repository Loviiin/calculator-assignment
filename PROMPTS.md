# AI prompts

## Implementation prompt

~~~text
Build a full-stack calculator for a take-home assignment scoped to 2–4 hours. Use React with TypeScript and Vite for the frontend and Go with net/http for the backend. Prioritize correctness, clear code, and reproducible tests.

Core behavior

- Implement addition, subtraction, multiplication, division, exponentiation, square root, and percentage. Support negative numbers, decimals, and zero.
- Build a responsive UI with two labeled inputs, an operation selector, a Calculate button, and a result area. Disable the second input when square root is selected. Support keyboard submission and show clear messages for invalid input, backend errors, and network failures.
- Send every calculation to the backend. Validate input in the frontend for immediate feedback and independently in the backend for correctness.
- Keep arithmetic separate from HTTP handlers so it can be unit-tested directly. Keep the frontend API client separate from the UI.
- Document the exact behavior and domain rules of exponentiation, square root, and percentage.

REST API

- Use POST /api/calculate with a JSON body such as {"operation":"divide","operands":[10,2]} or {"operation":"sqrt","operands":[9]}. Return HTTP 200 with {"result":5} and support CORS (Access-Control-Allow-Origin: * and OPTIONS preflight).
- Return HTTP 400 with a consistent JSON error body for malformed JSON, unknown operations, missing or extra operands, invalid numbers, division by zero, negative square roots, invalid exponentiation inputs, or non-finite results.
- Document the operation names, request and response shapes, and floating-point behavior. Make the frontend and backend work together with the documented local setup.

Verification

- In Go, test each operation, decimals, negative numbers, division by zero, domain errors, and invalid operands. Test the HTTP handler for successful requests, CORS preflight, and representative validation errors.
- In React, test successful submission and result display (including unary square root, power, and percentage), invalid input, and backend or network error handling. Assert that valid submissions send the selected operation and operands to the API.
- Run both test suites with coverage, verify the frontend production build, and smoke-test one successful calculation and one API error with the frontend and backend running together. Report the actual coverage and any checks you could not run.

Deliverables

- Put both applications, tests, and dependency lockfiles in one Git repository.
- Write a README with prerequisites, setup, commands to run both apps, an example success and error API call, commands to run tests and generate coverage, actual coverage results, and a brief design rationale and assumptions.
- Save the AI prompts used for the assignment in PROMPTS.md and link to it from the README. Preserve their original wording.
- Push the solution to the configured GitHub, GitLab, or equivalent repository if the destination and credentials are available. In the handoff, provide the verified repository URL, the checks run, and any unfinished items. If publication is blocked, report the exact blocker and leave the repository ready to push.
~~~

## Request to execute

~~~text
Implement this prompt
~~~
