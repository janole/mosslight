// For pieces the level must contain: fails loudly at load instead of drawing a broken scene.
export function required<T>(value: T | undefined | null, what: string): T 
{
    if (value === undefined || value === null) {throw new Error(`Mosslight is missing ${what}.`);}
    return value;
}
