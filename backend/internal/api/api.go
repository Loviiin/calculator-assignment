package api

import (
	"encoding/json"
	"io"
	"net/http"

	"calculator/internal/calculator"
)

type calculationRequest struct {
	Operation string     `json:"operation"`
	Operands  []*float64 `json:"operands"`
}

type calculationResponse struct {
	Result float64 `json:"result"`
}

type errorResponse struct {
	Error string `json:"error"`
}

// NewHandler registers the calculator HTTP endpoint.
func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/calculate", calculate)
	return mux
}

func calculate(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	if r.Method == http.MethodOptions {
		w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.WriteHeader(http.StatusNoContent)
		return
	}
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", "POST, OPTIONS")
		writeJSON(w, http.StatusMethodNotAllowed, errorResponse{"Use POST to calculate a result."})
		return
	}
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096))
	decoder.DisallowUnknownFields()
	var request calculationRequest
	if err := decoder.Decode(&request); err != nil || decoder.Decode(new(json.RawMessage)) != io.EOF {
		writeJSON(w, http.StatusBadRequest, errorResponse{"Send one JSON object with an operation and numeric operands."})
		return
	}

	operands := make([]float64, len(request.Operands))
	for i, operand := range request.Operands {
		if operand == nil {
			writeJSON(w, http.StatusBadRequest, errorResponse{"Operands must be finite numbers."})
			return
		}
		operands[i] = *operand
	}
	result, err := calculator.Calculate(request.Operation, operands)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, calculationResponse{Result: result})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
