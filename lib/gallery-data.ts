// ===== पूरी वेबसाइट का सेक्शन-वाइज मास्टर इमेज बैंक =====

// 1. पूजा सामग्री (samagri/ फ़ोल्डर)
export const SAMAGRI_IMAGES = {
    samagri_1: "/samagri/hawan-kit.jpg",
    samagri_2: "/samagri/grihapravesh-kit.jpg",
    samagri_3: "/samagri/nityapuja-kit.jpg",
    samagri_4: "/samagri/satyanarayanpuja-kit.jpg",
    samagri_5: "/samagri/rudravishek-kit.jpg",
    samagri_6: "/samagri/vivahsanskar-kit.jpg",
    samagri_7: "/samagri/namakaran-kit.jpg",
    samagri_8: "/samagri/navgrah-kit.jpg",
    samagri_9: "/samagri/pitrikarma-kit.jpg",
    samagri_10: "/samagri/dipawalinavratri-kit.jpg",

    "hawan-kit.jpg": "/samagri/hawan-kit.jpg",
    "grihapravesh-kit.jpg": "/samagri/grihapravesh-kit.jpg",
    "nityapuja-kit.jpg": "/samagri/nityapuja-kit.jpg",
    "satyanarayanpuja-kit.jpg": "/samagri/satyanarayanpuja-kit.jpg",
    "rudravishek-kit.jpg": "/samagri/rudravishek-kit.jpg",
    "vivahsanskar-kit.jpg": "/samagri/vivahsanskar-kit.jpg",
    "namakaran-kit.jpg": "/samagri/namakaran-kit.jpg",
    "navgrah-kit.jpg": "/samagri/navgrah-kit.jpg",
    "pitrikarma-kit.jpg": "/samagri/pitrikarma-kit.jpg",
    "dipawalinavratri-kit.jpg": "/samagri/dipawalinavratri-kit.jpg"
};

// 2. गैलरी व दर्शन (gallery/ व samagri/ फ़ोल्डर)
export const GALLERY_IMAGES = {
    hero_banner: "/gallery/hero-pooja.jpg",
    gallery_1: "/samagri/grihapravesh-kit.jpg",
    gallery_2: "/gallery/satyanarayanpuja-kit.jpg",
    gallery_3: "/gallery/navgrah-kit.jpg",
    gallery_4: "/gallery/namakaran-kit.jpg",
    gallery_5: "/gallery/vivahsanskar-kit.jpg",
    gallery_6: "/gallery/rudravishek-kit.jpg"
    // भविष्य की नई गैलरी इमेज यहाँ जोड़ें:
    // gallery_7: "/gallery/gallery-7.jpg",
};

// 3. योग व ध्यान (yoga.html — gallery/ फ़ोल्डर)
export const YOGA_IMAGES = {
    yoga_hot: "/gallery/yoga-hot.jpg",
    yoga_hatha: "/gallery/yoga-hatha.jpg",
    yoga_meditation: "/gallery/yoga-meditation.jpg",
    yoga_therapy: "/gallery/yoga-therapy.jpg",
    yoga_nidra: "/gallery/yoga-nidra.jpg",
    yoga_ashtanga: "/gallery/yoga-ashtanga.jpg",
    yoga_surya: "/gallery/yoga-surya.jpg",
    yoga_prenatal: "/gallery/yoga-prenatal.jpg"
};

// 4. पंडित व आचार्य प्रोफ़ाइल (gallery/ फ़ोल्डर)
export const PANDIT_IMAGES = {
    pandit_1: "/gallery/pandit-1.jpg",
    pandit_2: "/gallery/pandit-2.jpg",
    pandit_3: "/gallery/pandit-3.jpg",
    acharya_yoga_1: "/gallery/acharya-yoga-1.jpg",
    acharya_yoga_2: "/gallery/acharya-yoga-2.jpg"
};

// 5. पूजा व अनुष्ठान सेवाएँ (gallery/ फ़ोल्डर)
export const PUJA_SERVICES_IMAGES = {
    puja_grihapravesh: "/gallery/puja-grihapravesh.jpg",
    puja_satyanarayan: "/gallery/puja-satyanarayan.jpg",
    puja_rudrabhishek: "/gallery/puja-rudrabhishek.jpg",
    puja_hawan: "/gallery/puja-hawan.jpg",
    puja_vivah: "/gallery/puja-vivah.jpg",
    puja_navgrah: "/gallery/puja-navgrah.jpg"
};

// 6. धर्म ग्रंथ व शास्त्र प्रशिक्षण (books.html / shastra.html — gallery/ फ़ोल्डर)
export const SHASTRA_BOOKS_IMAGES = {
    book_gita: "/gallery/book-gita.jpg",
    book_ramayana: "/gallery/book-ramayana.jpg",
    book_mahabharata: "/gallery/book-mahabharata.jpg",
    book_vedas: "/gallery/book-vedas.jpg",
    book_upanishads: "/gallery/book-upanishads.jpg",
    book_puranas: "/gallery/book-puranas.jpg",
    book_darshana: "/gallery/book-darshana.jpg",
    book_panchatantra: "/gallery/book-panchatantra.jpg"
};

// 7. नामिन् / ज्योतिष / पंचांग बैनर (gallery/ फ़ोल्डर)
export const NAAMIN_IMAGES = {
    naamin_banner: "/gallery/naamin-banner.jpg",
    jyotish_banner: "/gallery/jyotish-banner.jpg",
    panchang_banner: "/gallery/panchang-banner.jpg"
};

// सभी सेक्शन ब्लॉक्स को एक मास्टर ऑब्जेक्ट में जोड़ना
export const SITE_IMAGES: Record<string, string> = Object.assign(
    {},
    SAMAGRI_IMAGES,
    GALLERY_IMAGES,
    YOGA_IMAGES,
    PANDIT_IMAGES,
    PUJA_SERVICES_IMAGES,
    SHASTRA_BOOKS_IMAGES,
    NAAMIN_IMAGES
);

const PLACEHOLDER =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="#1a1423"/></svg>'
    );

export const IMAGE_PLACEHOLDER = PLACEHOLDER;

/** Resolve a data-img key to a public path (client only merges custom localStorage items). */
export function siteImage(key: string): string {
    let custom: Record<string, string> = {};
    if (typeof window !== "undefined") {
        try {
            const list = JSON.parse(localStorage.getItem("custom_gallery_items") || "[]");
            if (Array.isArray(list)) list.forEach((i) => { if (i && i.key && i.url) custom[i.key] = i.url; });
        } catch (e) {}
    }
    const v = custom[key] || SITE_IMAGES[key] || key;
    return v.startsWith("/") || v.startsWith("http") || v.startsWith("data:") ? v : "/" + v;
}
