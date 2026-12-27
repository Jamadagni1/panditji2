export const EXP_TABS = ["timeline", "myth", "sanskrit", "family", "postpuja"] as const;

export type ExpTab = (typeof EXP_TABS)[number];

export const isExpTab = (value: string): value is ExpTab => (EXP_TABS as readonly string[]).includes(value);
