export interface MortgageScheduleRow {
  month: number;
  payment: number;
  principalPaid: number;
  interestPaid: number;
  balance: number;
}

interface ScheduleParams {
  principal: number;
  annualRatePct: number;
  termYears: number;
  monthlyPayment?: number;
  monthlyOverpayment?: number;
}

const monthlyRateFromAnnual = (annualRatePct: number): number =>
  annualRatePct / 100 / 12;

const defaultMonthlyPayment = (
  principal: number,
  annualRatePct: number,
  termYears: number
): number => {
  const months = termYears * 12;
  const monthlyRate = monthlyRateFromAnnual(annualRatePct);
  if (monthlyRate === 0) {
    return principal / months;
  }
  const numerator = monthlyRate * Math.pow(1 + monthlyRate, months);
  const denominator = Math.pow(1 + monthlyRate, months) - 1;
  return principal * (numerator / denominator);
};

export const buildAmortizationSchedule = ({
  principal,
  annualRatePct,
  termYears,
  monthlyPayment,
  monthlyOverpayment = 0,
}: ScheduleParams): MortgageScheduleRow[] => {
  const monthlyRate = monthlyRateFromAnnual(annualRatePct);
  const baselinePayment =
    monthlyPayment && monthlyPayment > 0
      ? monthlyPayment
      : defaultMonthlyPayment(principal, annualRatePct, termYears);
  const paymentPerMonth = baselinePayment + monthlyOverpayment;

  let balance = principal;
  let month = 1;
  const rows: MortgageScheduleRow[] = [];
  const maxMonths = termYears * 12 * 2;

  while (balance > 0.01 && month <= maxMonths) {
    const interestPaid = balance * monthlyRate;
    const principalPaid = paymentPerMonth - interestPaid;
    if (principalPaid <= 0) {
      break;
    }
    const actualPrincipalPaid = Math.min(principalPaid, balance);
    const actualPayment = actualPrincipalPaid + interestPaid;
    balance = Math.max(0, balance - actualPrincipalPaid);

    rows.push({
      month,
      payment: actualPayment,
      principalPaid: actualPrincipalPaid,
      interestPaid,
      balance,
    });
    month += 1;
  }

  return rows;
};

export const estimateInterestSavedWithOverpayment = (
  params: Omit<ScheduleParams, "monthlyOverpayment">,
  monthlyOverpayment: number
): { interestSaved: number; monthsSaved: number } => {
  const baseline = buildAmortizationSchedule({ ...params, monthlyOverpayment: 0 });
  const overpay = buildAmortizationSchedule({ ...params, monthlyOverpayment });

  const baselineInterest = baseline.reduce((sum, row) => sum + row.interestPaid, 0);
  const overpayInterest = overpay.reduce((sum, row) => sum + row.interestPaid, 0);

  return {
    interestSaved: Math.max(0, baselineInterest - overpayInterest),
    monthsSaved: Math.max(0, baseline.length - overpay.length),
  };
};
