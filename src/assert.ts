/** Returns a value that must exist, such as a piece the level must contain or an in-range lookup, and fails loudly instead of drawing a broken scene. */
export function required<T>(value: T | undefined | null, what: string): T
{
    if (value === undefined || value === null) {throw new Error(`Mosslight is missing ${what}.`);}
    return value;
}
