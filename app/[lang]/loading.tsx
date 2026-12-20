export default function Loading() {
    return (
        <main
            aria-busy="true"
            aria-label="Loading"
            style={{
                minHeight: "70vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "var(--bg)",
                paddingTop: "var(--nav-h)"
            }}
        >
            <div style={{ textAlign: "center", color: "var(--muted)" }}>
                <div
                    style={{
                        width: 44,
                        height: 44,
                        margin: "0 auto 14px",
                        borderRadius: "50%",
                        background: "var(--surface-2)",
                        border: "1px solid var(--border-strong)",
                        color: "var(--maroon)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "1.1rem"
                    }}
                >
                    <i className="fas fa-om"></i>
                </div>
                <p style={{ fontSize: "0.95rem", fontWeight: 500 }}>लोड हो रहा है…</p>
            </div>
        </main>
    );
}
