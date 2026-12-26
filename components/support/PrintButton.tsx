"use client";

/** Opens the browser print dialog for the receipt page. */
export default function PrintButton({ label }: { label: string }) {
    return (
        <button type="button" className="link-btn" onClick={() => window.print()}>
            {label}
        </button>
    );
}
