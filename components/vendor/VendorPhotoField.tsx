"use client";
import { ChangeEvent, useState } from "react";
import { useLang } from "@/lib/lang";
import { uploadVendorPhoto } from "@/components/vendor/vendor-upload";

type Props = {
    label: string;
    value: string;
    onChange: (url: string) => void;
    hint?: string;
};

export default function VendorPhotoField({ label, value, onChange, hint }: Props) {
    const { tr } = useLang();
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");

    const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        setError("");
        setUploading(true);
        try {
            const result = await uploadVendorPhoto(file);
            if ("url" in result) onChange(result.url);
            else setError(tr(result.error));
        } catch {
            setError(tr("Network error while uploading the photo."));
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="mp-field">
            <span className="mp-label">{label}</span>
            <div className="vd-photo-row">
                {value ? (
                    <img src={value} alt="" className="vd-photo-preview" />
                ) : (
                    <span className="vd-photo-empty" aria-hidden="true">
                        <i className="fas fa-image"></i>
                    </span>
                )}
                <div className="mp-inline-actions">
                    <label className="mp-btn-ghost mp-btn-sm">
                        <i className={uploading ? "fas fa-spinner fa-spin" : "fas fa-upload"} aria-hidden="true"></i>{" "}
                        {uploading ? tr("Uploading...") : tr("Choose Photo")}
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleFile}
                            disabled={uploading}
                            className="vd-file-input"
                        />
                    </label>
                    {value && (
                        <button type="button" className="mp-btn-ghost mp-btn-sm" onClick={() => onChange("")}>
                            {tr("Remove")}
                        </button>
                    )}
                </div>
            </div>
            {hint && <span className="mp-hint">{tr(hint)}</span>}
            {error && <span className="mp-hint vd-hint-gold" role="alert">{error}</span>}
        </div>
    );
}
