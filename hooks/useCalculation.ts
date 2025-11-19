
import { useMemo } from 'react';
import { FormState, CalculationResult } from '../types';
import { calculate } from '../services/calculatorService';

export const useCalculation = (inputs: FormState): CalculationResult => {
  return useMemo(() => {
    return calculate(inputs);
  }, [inputs]);
};
