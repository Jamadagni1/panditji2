import { ImageResponse } from "next/og";

// Share image for WhatsApp, Facebook and X previews. Latin text only: the default font has no Devanagari glyphs.
export const alt = "Panditji Seva: verified Brahmin pandits for home and live online pujas";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
    return new ImageResponse(
        (
            <div
                style={{
                    height: "100%",
                    width: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    padding: "80px",
                    background: "linear-gradient(135deg, #FFF7EC 0%, #F6E3C4 100%)",
                    color: "#2A1A12",
                    fontFamily: "sans-serif"
                }}
            >
                <div style={{ fontSize: 30, letterSpacing: 4, color: "#B45309" }}>PANDITJI SEVA</div>
                <div style={{ fontSize: 72, fontWeight: 700, marginTop: 20, lineHeight: 1.1 }}>Verified Brahmin pandits for your puja</div>
                <div style={{ fontSize: 34, marginTop: 28 }}>At home or live online. Book on WhatsApp in minutes.</div>
            </div>
        ),
        size
    );
}
