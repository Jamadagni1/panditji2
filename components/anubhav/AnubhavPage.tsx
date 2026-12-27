"use client";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import TimelinePanel from "@/components/anubhav/TimelinePanel";
import MythPanel from "@/components/anubhav/MythPanel";
import SanskritPanel from "@/components/anubhav/SanskritPanel";
import FamilyPanel from "@/components/anubhav/FamilyPanel";
import PostPujaPanel from "@/components/anubhav/PostPujaPanel";
import { ExpTab } from "@/components/anubhav/tabs";

const EXP_PILLS: { key: ExpTab; icon: string; label: string }[] = [
    { key: "timeline", icon: "fa-route", label: "1. संकल्प से पूर्णाहुति तक" },
    { key: "myth", icon: "fa-shield-heart", label: "2. भ्रम बनाम शास्त्र" },
    { key: "sanskrit", icon: "fa-language", label: "3. संस्कृत शब्द-मूल खोज" },
    { key: "family", icon: "fa-children", label: "4. परिवार व बच्चों के संस्कार" },
    { key: "postpuja", icon: "fa-leaf", label: "5. अनुष्ठान के बाद की दिनचर्या" }
];

/** Each tab is its own URL (/anubhav/[tab]); the route passes the active tab in. */
export default function AnubhavPage({ tab }: { tab: ExpTab }) {
    const { tr } = useLang();

    return (
        <div className="anubhav-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i>{" "}{tr("पूजा टूल्स")}</Link></li>
                <li><Link className="nav-link" href="/yoga"><i className="fas fa-spa"></i>{" "}{tr("योग")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i>{" "}{tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            <Reveal />

            <section className="section">
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            {tr("वैदिक")}{" "}<span className="anb-accent">{tr("अनुभव एवं शास्त्र स्पष्टता")}</span>
                        </h1>
                        <p className="section-subtitle">
                            {tr("केवल बुकिंग नहीं—अनुष्ठान का वास्तविक भाव, भय-मुक्त शास्त्र ज्ञान, संस्कृत शब्द-मूल, परिवार के लिए संस्कार संवाद और पूजा के बाद की सात्विक दिनचर्या।")}
                        </p>

                        <div className="exp-nav-pills" role="tablist">
                            {EXP_PILLS.map((p) => (
                                <Link
                                    key={p.key}
                                    href={p.key === "timeline" ? "/anubhav" : `/anubhav/${p.key}`}
                                    className={`exp-pill-btn${tab === p.key ? " active" : ""}`}
                                    aria-current={tab === p.key ? "page" : undefined}
                                >
                                    <i className={`fas ${p.icon}`}></i> {tr(p.label)}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div>
                        <TimelinePanel active={tab === "timeline"} />
                        <MythPanel active={tab === "myth"} />
                        <SanskritPanel active={tab === "sanskrit"} />
                        <FamilyPanel active={tab === "family"} />
                        <PostPujaPanel active={tab === "postpuja"} />
                    </div>
                </div>
            </section>
        </div>
    );
}
