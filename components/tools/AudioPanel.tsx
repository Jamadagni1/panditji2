"use client";
import { useState } from "react";

/** Plays one mantra clip; shows a notice instead of a broken player when the file is missing. */
function AudioClip({ src }: { src: string }) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return (
            <p style={{ marginTop: "10px", opacity: 0.8 }}>ऑडियो अभी उपलब्ध नहीं है। कृपया बाद में प्रयास करें।</p>
        );
    }

    return (
        <audio controls preload="none" style={{ width: "100%", marginTop: "10px" }}>
            <source src={src} type="audio/mpeg" onError={() => setFailed(true)} />
            आपका ब्राउज़र ऑडियो सपोर्ट नहीं करता।
        </audio>
    );
}

export default function AudioPanel({ active }: { active: boolean }) {
    return (
        <div className={`tool-panel${active ? " active" : ""}`}>
            <h2 className="tool-heading">5. प्रमाणित विद्वानों का मंत्र उच्चारण सुनें</h2>
            <p style={{ marginBottom: "1.5rem", opacity: 0.85 }}>
                बुकिंग से पहले हमारे गुरुकुल एवं संस्कृत विश्वविद्यालय से शिक्षित पंडितों का शुद्ध वैदिक उच्चारण सुनें।
            </p>
            <div className="audio-grid">
                <div className="audio-card">
                    <span className="puja-tag">यजुर्वेद आचार्य • काशी</span>
                    <h3>पं. राघवेन्द्र शास्त्री</h3>
                    <p>12+ वर्ष अनुभव | गृह प्रवेश, रुद्राभिषेक</p>
                    <AudioClip src="/audio/mantra1.mp3" />
                </div>
                <div className="audio-card">
                    <span className="puja-tag">ज्योतिष एवं कर्मकांड • हरिद्वार</span>
                    <h3>पं. विवेकानन्द मिश्रा</h3>
                    <p>9+ वर्ष अनुभव | हवन, नवग्रह शांति, विवाह</p>
                    <AudioClip src="/audio/mantra2.mp3" />
                </div>
            </div>
        </div>
    );
}
