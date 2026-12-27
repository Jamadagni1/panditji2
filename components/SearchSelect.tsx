"use client";
import { useId, useState, type KeyboardEvent } from "react";

type Option = { value: string; label: string };

/** A themed dropdown that filters as you type. `allLabel` is the empty choice. */
export default function SearchSelect({
    value,
    onChange,
    options,
    allLabel,
    ariaLabel,
    className = ""
}: {
    value: string;
    onChange: (value: string) => void;
    options: Option[];
    allLabel: string;
    ariaLabel: string;
    className?: string;
}) {
    const listId = useId();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);

    const all = [{ value: "", label: allLabel }, ...options];
    const needle = query.trim().toLowerCase();
    const shown = needle ? all.filter((o) => o.value && o.label.toLowerCase().includes(needle)) : all;
    const selected = options.find((o) => o.value === value)?.label ?? value;

    const show = () => {
        setQuery("");
        setActive(Math.max(0, all.findIndex((o) => o.value === value)));
        setOpen(true);
    };
    const pick = (option: Option) => {
        onChange(option.value);
        setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) return show();
            const step = e.key === "ArrowDown" ? 1 : -1;
            const next = (active + step + shown.length) % (shown.length || 1);
            setActive(next);
            document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
        } else if (e.key === "Enter" && open) {
            e.preventDefault();
            if (shown[active]) pick(shown[active]);
        } else if (e.key === "Escape") {
            setOpen(false);
        }
    };

    return (
        <div className="search-select">
            <input
                type="text"
                role="combobox"
                className={className}
                aria-label={ariaLabel}
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined}
                autoComplete="off"
                value={open ? query : value ? selected : ""}
                placeholder={open && value ? selected : allLabel}
                onFocus={show}
                onClick={() => !open && show()}
                onBlur={() => setOpen(false)}
                onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                    setOpen(true);
                }}
                onKeyDown={onKeyDown}
            />
            <i className="fas fa-chevron-down search-select-arrow" aria-hidden="true"></i>
            {open && (
                // Keeps focus in the input, so blur does not close the list before the click lands.
                <ul className="search-select-list" id={listId} role="listbox" aria-label={ariaLabel} onMouseDown={(e) => e.preventDefault()}>
                    {shown.map((o, i) => (
                        <li
                            key={o.value}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={o.value === value}
                            className={i === active ? "active" : undefined}
                            onMouseEnter={() => setActive(i)}
                            onClick={() => pick(o)}
                        >
                            {o.label}
                        </li>
                    ))}
                    {!shown.length && <li className="search-select-none" role="presentation">—</li>}
                </ul>
            )}
        </div>
    );
}
