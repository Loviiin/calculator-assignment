package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestCalculateEndpointReturnsResult(t *testing.T) {
	tests := []struct {
		name string
		body string
		want float64
	}{
		{"divide", `{"operation":"divide","operands":[10,2]}`, 5},
		{"sqrt", `{"operation":"sqrt","operands":[9]}`, 3},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			response := request(http.MethodPost, test.body)

			var payload struct{ Result *float64 }
			if response.Code != http.StatusOK || json.Unmarshal(response.Body.Bytes(), &payload) != nil ||
				payload.Result == nil || *payload.Result != test.want {
				t.Fatalf("response = %d %s; want 200 with result %v", response.Code, response.Body, test.want)
			}
			if got := response.Header().Get("Content-Type"); got != "application/json" {
				t.Fatalf("Content-Type = %q; want application/json", got)
			}
			if got := response.Header().Get("Access-Control-Allow-Origin"); got != "*" {
				t.Fatalf("Access-Control-Allow-Origin = %q; want *", got)
			}
		})
	}
}

func TestCalculateEndpointRejectsInvalidRequests(t *testing.T) {
	tests := []struct {
		name string
		body string
	}{
		{"malformed JSON", `{"operation":`},
		{"multiple JSON objects", `{"operation":"add","operands":[1,2]} {}`},
		{"unexpected field", `{"operation":"add","operands":[1,2],"ignore":true}`},
		{"missing operation", `{"operands":[1,2]}`},
		{"unknown operation", `{"operation":"cube","operands":[1,2]}`},
		{"missing operands", `{"operation":"add"}`},
		{"extra operand", `{"operation":"add","operands":[1,2,3]}`},
		{"sqrt extra operand", `{"operation":"sqrt","operands":[9,2]}`},
		{"negative square root", `{"operation":"sqrt","operands":[-4]}`},
		{"fractional power of negative", `{"operation":"power","operands":[-4,0.5]}`},
		{"null operand", `{"operation":"add","operands":[null,2]}`},
		{"string operand", `{"operation":"add","operands":["1",2]}`},
		{"numeric literal out of range", `{"operation":"add","operands":[1e999,2]}`},
		{"result out of range", `{"operation":"multiply","operands":[1e308,2]}`},
		{"division by zero", `{"operation":"divide","operands":[10,0]}`},
		{"oversize body", strings.Repeat(" ", 4096) + `{"operation":"add","operands":[1,2]}`},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			response := request(http.MethodPost, test.body)

			var payload struct{ Error string }
			if response.Code != http.StatusBadRequest ||
				response.Header().Get("Content-Type") != "application/json" ||
				json.Unmarshal(response.Body.Bytes(), &payload) != nil || payload.Error == "" {
				t.Fatalf("response = %d %s; want 400 with a JSON error", response.Code, response.Body)
			}
		})
	}
}

func TestCalculateEndpointRequiresPost(t *testing.T) {
	response := request(http.MethodGet, "")
	if response.Code != http.StatusMethodNotAllowed || response.Header().Get("Allow") != "POST, OPTIONS" {
		t.Fatalf("response = %d %v; want method not allowed with Allow: POST, OPTIONS", response.Code, response.Header())
	}
}

func TestCalculateEndpointAllowsOptionsPreflight(t *testing.T) {
	response := request(http.MethodOptions, "")
	if response.Code != http.StatusNoContent ||
		response.Header().Get("Access-Control-Allow-Origin") != "*" ||
		response.Header().Get("Access-Control-Allow-Methods") != "POST, OPTIONS" ||
		response.Header().Get("Access-Control-Allow-Headers") != "Content-Type" {
		t.Fatalf("response = %d %v; want 204 with CORS preflight headers", response.Code, response.Header())
	}
}

func request(method, body string) *httptest.ResponseRecorder {
	response := httptest.NewRecorder()
	NewHandler().ServeHTTP(response, httptest.NewRequest(method, "/api/calculate", strings.NewReader(body)))
	return response
}
