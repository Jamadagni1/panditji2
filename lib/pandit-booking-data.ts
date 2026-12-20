import { DEFAULT_HOME } from "@/lib/site-config-defaults";

export type PanditListItem = {
    id: string;
    name: string;
    city: string;
    languages: string[];
    specialties: string[];
    experienceYears: number | null;
    photoUrl: string | null;
    avatar: string;
    rating: string;
    bio: string;
};

export type PanditPujaService = {
    name: string;
    tag: string;
    desc: string;
    duration: string;
    pricePaise: number;
    samagriNote: string;
    includes: string[];
    excludes: string[];
    cancellationPolicy: string;
};

export const PANDIT_CITIES: string[] = [
    "Hyderabad",
    "Delhi NCR",
    "Mumbai",
    "Varanasi",
    "Bengaluru",
    "Pune",
    "Jaipur",
    "Ahmedabad",
    "Kolkata",
    "Chennai",
    "Lucknow",
    "Prayagraj",
    "Ayodhya",
    "Ujjain"
];

export const TIME_SLOTS: string[] = [
    "06:00 AM - 08:00 AM",
    "08:00 AM - 10:00 AM",
    "10:00 AM - 12:00 PM",
    "12:00 PM - 02:00 PM",
    "04:00 PM - 06:00 PM",
    "06:00 PM - 08:00 PM"
];

export const PREFERRED_LANGUAGES: string[] = [
    "Hindi",
    "Sanskrit",
    "English",
    "Telugu",
    "Tamil",
    "Kannada",
    "Marathi",
    "Bengali",
    "Gujarati"
];

export const PANDIT_PUJA_SERVICES: PanditPujaService[] = [
    {
        name: "Griha Pravesh Puja",
        tag: "Home & Vastu",
        desc: "Complete Vedic housewarming ritual including Ganesh Puja, Kalash Sthapana, Vastu Shanti, Navgraha Puja, and Havan for peace and prosperity.",
        duration: "3 - 4 hours",
        pricePaise: 510000,
        samagriNote: "Choose Samagri kit during booking or request a checklist to arrange locally.",
        includes: [
            "Verified Vedic Pandit visit at your home",
            "Ganesh Puja, Kalash Sthapana, and Vastu Shanti",
            "Navgraha Puja, Havan, and Purnahuti",
            "Aarti and auspicious Griha Pravesh Sankalp"
        ],
        excludes: [
            "Puja Samagri (unless selected as add-on)",
            "Fresh flowers, fruits, milk, and sweets",
            "Prasad distribution containers"
        ],
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot."
    },
    {
        name: "Satyanarayan Katha",
        tag: "Katha & Vrat",
        desc: "Auspicious Vishnu puja and sacred Satyanarayan Vrat Katha performed for family wellbeing, gratitude, and new beginnings.",
        duration: "2 - 2.5 hours",
        pricePaise: 250000,
        samagriNote: "Samagri kit available on request; host arranges Panchamrit and Prasad.",
        includes: [
            "Qualified Pandit for full Katha & Puja vidhi",
            "Ganesh, Kalash, and Navgraha invocation",
            "Five-chapter Satyanarayan Katha recitation",
            "Aarti and Ashirvad"
        ],
        excludes: [
            "Panchamrit, Sooji Halwa / Panjiri Prasad",
            "Fruits, flowers, and tulsi leaves",
            "Puja Samagri (if opted out)"
        ],
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot."
    },
    {
        name: "Rudrabhishek",
        tag: "Shiva Ritual",
        desc: "Sacred bathing of Shivling with Vedic chanting of Shri Rudram and Namakam-Chamakam for health, harmony, and spiritual upliftment.",
        duration: "1.5 - 2 hours",
        pricePaise: 310000,
        samagriNote: "Host typically provides fresh milk, curd, honey, ghee, and bilva leaves.",
        includes: [
            "Experienced Acharya trained in Shukla Yajurveda",
            "Sankalp, Ganesh Puja, and Shiva Aavahan",
            "Full Rudrashtadhyayi Abhishek chanting",
            "Bhasma Aarti and Ashirvad"
        ],
        excludes: [
            "Panchamrit liquids (milk, curd, ghee, honey, sugarcane juice)",
            "Bilva patra, flowers, and Shivling setup",
            "Puja Samagri (if opted out)"
        ],
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot."
    },
    {
        name: "Ganesh Puja",
        tag: "Auspicious Start",
        desc: "Invocation of Lord Ganesha to remove obstacles and bless a new venture, office opening, vehicle, or family milestone.",
        duration: "1 - 1.5 hours",
        pricePaise: 210000,
        samagriNote: "Basic samagri kit can be arranged by our Pandit upon request.",
        includes: [
            "Verified Pandit visit at home or office",
            "Ganesh Sthapana, Shodashopchar Puja",
            "Modak Naivedya offering & Aarti",
            "Auspicious Muhurat Sankalp"
        ],
        excludes: [
            "Durva grass, fresh flowers, and Modak sweets",
            "Puja Samagri (if opted out)"
        ],
        cancellationPolicy: "Free cancellation or rescheduling up to 12 hours before the scheduled slot."
    },
    {
        name: "Vastu Shanti",
        tag: "Home & Vastu",
        desc: "Traditional Vedic ceremony to balance directional energies and resolve Vastu doshas in homes, offices, or commercial spaces.",
        duration: "2.5 - 3 hours",
        pricePaise: 450000,
        samagriNote: "Optional Samagri kit includes Vastu Pratima, Kalash, and Havan herbs.",
        includes: [
            "Senior Vedic Pandit consultation & ritual",
            "Vastu Purush Mandal Puja and Dikpal Aavahan",
            "Navgraha Shanti and Vastu Havan",
            "Energy purification & Aarti"
        ],
        excludes: [
            "Fresh flowers, fruits, and dry coconut",
            "Puja Samagri (unless selected)"
        ],
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot."
    },
    {
        name: "Navgraha Shanti",
        tag: "Graha Shanti",
        desc: "Dedicated pacification ritual for the nine planetary deities to reduce dosha effects and invite stability, clarity, and growth.",
        duration: "2.5 - 3 hours",
        pricePaise: 410000,
        samagriNote: "Samagri kit includes nine-grain set, planetary samidha, and havan essentials.",
        includes: [
            "Vedic Jyotish & Karmakand Pandit",
            "Navgraha Mandal Sthapana & Beej Mantra Jaap",
            "Navgraha Havan with Samidha",
            "Purnahuti and Shanti Path"
        ],
        excludes: [
            "Fresh fruits, sweets, and nine colored cloths (if host prefers to provide)",
            "Puja Samagri (if opted out)"
        ],
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot."
    },
    {
        name: "Namakaran Sanskar",
        tag: "Sanskaar",
        desc: "Joyous Vedic baby naming ceremony invoking blessings for the newborn's longevity, wisdom, and bright future.",
        duration: "1.5 - 2 hours",
        pricePaise: 250000,
        samagriNote: "Includes traditional Janma Nakshatra check and auspicious syllable guidance.",
        includes: [
            "Verified Pandit for full Namakaran vidhi",
            "Ganesh, Kalash, and Matrika Pujan",
            "Nakshatra-based auspicious name consultation",
            "Baby blessing ceremony & Aarti"
        ],
        excludes: [
            "Flowers, fruits, and celebration sweets",
            "Silver/brass plate for writing the name",
            "Puja Samagri (if opted out)"
        ],
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot."
    },
    {
        name: "Mundan Sanskar",
        tag: "Sanskaar",
        desc: "Traditional Chudakarma (first hair-toning) Vedic ceremony performed for the child's health, purity, and auspicious growth.",
        duration: "1.5 - 2 hours",
        pricePaise: 280000,
        samagriNote: "Barber arrangement is coordinated separately by the family.",
        includes: [
            "Vedic Pandit for Mundan & Chudakarma vidhi",
            "Ganesh, Kalash, and Kuldevta invocation",
            "Shanti Havan and blessings for the child",
            "Aarti and Ashirvad"
        ],
        excludes: [
            "Barber/Nai service fee",
            "Fresh flowers, fruits, and prasad",
            "Puja Samagri (if opted out)"
        ],
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot."
    }
];

const FALLBACK_META: Pick<PanditListItem, "city" | "languages" | "specialties" | "experienceYears">[] = [
    {
        city: "Varanasi",
        languages: ["Hindi", "Sanskrit", "English"],
        specialties: ["Griha Pravesh Puja", "Vivah Sanskar", "Satyanarayan Katha"],
        experienceYears: 18
    },
    {
        city: "Jaipur",
        languages: ["Hindi", "Sanskrit", "Gujarati"],
        specialties: ["Vivah Sanskar", "Namakaran Sanskar", "Ganesh Puja"],
        experienceYears: 15
    },
    {
        city: "Delhi NCR",
        languages: ["Hindi", "Sanskrit", "English"],
        specialties: ["Rudrabhishek", "Vastu Shanti", "Navgraha Shanti"],
        experienceYears: 12
    }
];

export const FALLBACK_PANDITS: PanditListItem[] = DEFAULT_HOME.pandits.map((p, i) => {
    const meta = FALLBACK_META[i] ?? FALLBACK_META[0];
    return {
        id: `pandit-${i + 1}`,
        name: p.name,
        city: meta.city,
        languages: meta.languages,
        specialties: meta.specialties,
        experienceYears: meta.experienceYears,
        photoUrl: null,
        avatar: p.avatar,
        rating: p.rating,
        bio: p.desc
    };
});
