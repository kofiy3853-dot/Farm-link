/** Round a monetary amount to 2 decimal places using banker-safe rounding. */
export function roundMoney(value: number): number {
    if (!Number.isFinite(value)) return 0;
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** True when the value is a finite number greater than zero. */
export function isPositiveMoney(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/** True when the value is a finite number greater than or equal to zero. */
export function isNonNegativeMoney(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
