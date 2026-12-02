import { AppError } from './app-error';

export const parsePositiveIntId = (
  rawId: string | string[],
  label = 'id'
): number => {
  if (typeof rawId !== 'string') {
    throw new AppError(400, `Invalid ${label}`);
  }
  if (!/^\d+$/.test(rawId)) {
    throw new AppError(400, `Invalid ${label}`);
  }
  const parsed = Number(rawId);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new AppError(400, `Invalid ${label}`);
  }
  return parsed;
};

export const formatMoney = (value: string | number): string => {
  const num = typeof value === 'number' ? value : Number(value);
  return num.toFixed(2);
};
