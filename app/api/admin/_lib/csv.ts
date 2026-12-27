/** Cells starting with = + - @ (after optional whitespace) are neutralised so spreadsheets do not run them as formulas. */
export function csvCell(value: unknown): string {
    const raw = String(value ?? "");
    const safe = /^\s*[=+\-@]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
}
