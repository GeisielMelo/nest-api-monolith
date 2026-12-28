export interface AnalysisInput {
  amount: number
  installments: number
  monthlyIncome: number
}

const APPROVED_UP_TO = 0.3
const REVIEWED_UP_TO = 0.4
const ALWAYS_REVIEWED_ABOVE = 10_000_00

export function analyseCredit({ amount, installments, monthlyIncome }: AnalysisInput) {
  const incomeShare = amount / installments / monthlyIncome
  if (incomeShare > REVIEWED_UP_TO) return { result: 'denied', reason: 'installment_too_high', incomeShare }
  if (incomeShare > APPROVED_UP_TO)
    return { result: 'manual_review', reason: 'installment_near_limit', incomeShare }
  if (amount > ALWAYS_REVIEWED_ABOVE)
    return { result: 'manual_review', reason: 'check_document', incomeShare }
  return { result: 'approved', reason: 'installment_within_limit', incomeShare }
}
