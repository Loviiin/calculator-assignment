package calculator

import (
	"errors"
	"math"
)

// Calculate applies an operation to one or two finite, ordered operands.
func Calculate(operation string, operands []float64) (float64, error) {
	for _, operand := range operands {
		if !isFinite(operand) {
			return 0, errors.New("operands must be finite numbers")
		}
	}
	if operation == "sqrt" {
		if len(operands) != 1 {
			return 0, errors.New("enter one number for square root")
		}
		if operands[0] < 0 {
			return 0, errors.New("square root of a negative number is undefined")
		}
		result := math.Sqrt(operands[0])
		if result == 0 {
			return 0, nil
		}
		return result, nil
	}
	if len(operands) != 2 {
		return 0, errors.New("enter exactly two numbers")
	}
	left, right := operands[0], operands[1]
	var result float64
	switch operation {
	case "add":
		result = left + right
	case "subtract":
		result = left - right
	case "multiply":
		result = left * right
	case "divide":
		if right == 0 {
			return 0, errors.New("division by zero is undefined")
		}
		result = left / right
	case "power":
		if left == 0 && right < 0 {
			return 0, errors.New("zero cannot be raised to a negative power")
		}
		result = math.Pow(left, right)
		if math.IsNaN(result) {
			return 0, errors.New("negative base requires an integer exponent")
		}
	case "percent":
		result = (left * right) / 100
		if math.IsInf(result, 0) {
			result = (left / 100) * right
		}
	default:
		return 0, errors.New("choose add, subtract, multiply, divide, power, sqrt, or percent")
	}
	if !isFinite(result) {
		return 0, errors.New("result is out of range")
	}
	if result == 0 {
		return 0, nil
	}
	return result, nil
}

func isFinite(value float64) bool {
	return !math.IsNaN(value) && !math.IsInf(value, 0)
}
