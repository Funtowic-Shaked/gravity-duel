export function clamp(value: number): number {
    if (Math.max(value, 1) <= 1 && Math.min(value, -1) >= -1)
        return value;
    return 0;
}
