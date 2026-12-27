"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/lib/lang";
import { withLang } from "@/lib/i18n/config";
import SearchSelect from "@/components/SearchSelect";
import type { HomeCategory } from "./live-data";

/** Search and location selector. Submits to /services with the query params that page reads: q, city, category. */
export default function HomeSearch({ categories, cities }: { categories: HomeCategory[]; cities: string[] }) {
    const { lang, tr } = useLang();
    const router = useRouter();
    const [q, setQ] = useState("");
    const [city, setCity] = useState("");
    const [category, setCategory] = useState("");

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (city) params.set("city", city);
        if (category) params.set("category", category);
        const query = params.toString();
        router.push(withLang(lang, "/services") + (query ? `?${query}` : ""));
    };

    return (
        <section className="section home-search-section">
            <div className="container">
                <form className="home-search" role="search" onSubmit={submit}>
                    <label className="home-search-field">
                        <i className="fas fa-search" aria-hidden="true"></i>
                        <input
                            type="search"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder={tr("पूजा, पंडित, कोर्स या सेवा खोजें")}
                            aria-label={tr("खोजें")}
                            maxLength={100}
                        />
                    </label>
                    <div className="home-search-field">
                        <i className="fas fa-map-marker-alt" aria-hidden="true"></i>
                        <SearchSelect
                            value={city}
                            onChange={setCity}
                            options={cities.map((name) => ({ value: name, label: tr(name) }))}
                            allLabel={tr("सभी शहर")}
                            ariaLabel={tr("शहर चुनें")}
                        />
                    </div>
                    <div className="home-search-field">
                        <i className="fas fa-th-large" aria-hidden="true"></i>
                        <SearchSelect
                            value={category}
                            onChange={setCategory}
                            options={categories.map((c) => ({ value: c.slug, label: tr(c.name) }))}
                            allLabel={tr("सभी श्रेणियाँ")}
                            ariaLabel={tr("श्रेणी चुनें")}
                        />
                    </div>
                    <button type="submit" className="puja-book-btn">
                        <i className="fas fa-search" aria-hidden="true"></i> {tr("खोजें")}
                    </button>
                </form>
            </div>
        </section>
    );
}
