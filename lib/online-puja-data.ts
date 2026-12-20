export type TempleItem = {
    id: string;
    slug: string;
    name: string;
    city: string;
    state: string;
    deity: string;
    desc: string;
    photoUrl: string | null;
    icon: string;
};

export type OnlinePujaPackage = {
    id: string;
    slug: string;
    templeId: string | null;
    templeSlug: string;
    name: string;
    tag: string;
    desc: string;
    duration: string;
    pricePaise: number;
    includes: string[];
    excludes: string[];
    prasadAvailable: boolean;
    prasadFeePaise: number;
    cancellationPolicy: string;
};

export const ONLINE_PUJA_TIME_SLOTS: string[] = [
    "06:30 AM - 08:00 AM",
    "08:30 AM - 10:00 AM",
    "10:30 AM - 12:00 PM",
    "04:00 PM - 05:30 PM",
    "06:00 PM - 07:30 PM"
];

export const FALLBACK_TEMPLES: TempleItem[] = [
    {
        id: "temple-kashi-vishwanath",
        slug: "kashi-vishwanath",
        name: "Shri Kashi Vishwanath Dham",
        city: "Varanasi",
        state: "Uttar Pradesh",
        deity: "Lord Shiva",
        desc: "One of the twelve sacred Jyotirlingas on the banks of the holy Ganga, revered for Rudrabhishek, Mahamrityunjaya Jaap, and liberation blessings.",
        photoUrl: null,
        icon: "fas fa-gopuram"
    },
    {
        id: "temple-mahakaleshwar",
        slug: "mahakaleshwar",
        name: "Shri Mahakaleshwar Jyotirlinga",
        city: "Ujjain",
        state: "Madhya Pradesh",
        deity: "Lord Shiva (Mahakal)",
        desc: "The iconic Dakshinamurti Jyotirlinga in sacred Ujjain, renowned for Kaal Sarp Dosh, Mangal Dosh, and Mahakal Rudrabhishek rituals.",
        photoUrl: null,
        icon: "fas fa-om"
    },
    {
        id: "temple-somnath",
        slug: "somnath",
        name: "Shri Somnath Jyotirlinga",
        city: "Veraval (Somnath)",
        state: "Gujarat",
        deity: "Lord Shiva",
        desc: "The first among the twelve Adi Jyotirlingas on the Arabian Sea coast, offering serene Vedic Laghu Rudra and family Sankalp pujas.",
        photoUrl: null,
        icon: "fas fa-gopuram"
    },
    {
        id: "temple-tirupati",
        slug: "sri-venkateswara-tirupati",
        name: "Sri Venkateswara Temple",
        city: "Tirupati",
        state: "Andhra Pradesh",
        deity: "Lord Vishnu (Balaji)",
        desc: "Sacred Tirumala shrine dedicated to Lord Venkateswara, celebrated for family prosperity Sankalp, Archana, and Kalyanotsavam prayers.",
        photoUrl: null,
        icon: "fas fa-hands-praying"
    },
    {
        id: "temple-siddhivinayak",
        slug: "siddhivinayak",
        name: "Shree Siddhivinayak Temple",
        city: "Mumbai",
        state: "Maharashtra",
        deity: "Lord Ganesha",
        desc: "Beloved shrine of Vighnaharta Ganesha in Mumbai for Sankalp Archana, new business blessings, and obstacle removal.",
        photoUrl: null,
        icon: "fas fa-gopuram"
    },
    {
        id: "temple-meenakshi",
        slug: "meenakshi-amman",
        name: "Arulmigu Meenakshi Amman Temple",
        city: "Madurai",
        state: "Tamil Nadu",
        deity: "Goddess Meenakshi & Lord Sundareswarar",
        desc: "Historic Dravidian temple known for divine Devi Archana, marital harmony prayers, and Kumkum Archanai blessings.",
        photoUrl: null,
        icon: "fas fa-gopuram"
    }
];

export const FALLBACK_ONLINE_PUJAS: OnlinePujaPackage[] = [
    {
        id: "puja-kashi-rudrabhishek",
        slug: "kashi-rudrabhishek",
        templeId: "temple-kashi-vishwanath",
        templeSlug: "kashi-vishwanath",
        name: "Kashi Rudrabhishek Sankalp",
        tag: "Shiva Ritual",
        desc: "Dedicated Rudrabhishek performed in your name and gotra by Kashi Vedic Acharyas with sacred Ganga Jal and Panchamrit.",
        duration: "45 - 60 mins",
        pricePaise: 210000,
        includes: [
            "Personalized Sankalp with devotee name & gotra",
            "Complete Rudrabhishek chanting by temple pandit",
            "Short video confirmation clip on WhatsApp",
            "Digital Sankalp receipt"
        ],
        excludes: [
            "Courier delivery of Prasad (optional add-on)",
            "Special gold/silver vessel offerings"
        ],
        prasadAvailable: true,
        prasadFeePaise: 25100,
        cancellationPolicy: "Full refund or free reschedule up to 24 hours before the puja date."
    },
    {
        id: "puja-kashi-mahamrityunjaya",
        slug: "kashi-mahamrityunjaya-jaap",
        templeId: "temple-kashi-vishwanath",
        templeSlug: "kashi-vishwanath",
        name: "Mahamrityunjaya Jaap (11,000 Chants)",
        tag: "Health & Peace",
        desc: "Powerful Vedic Mahamrityunjaya mantra recitation in Kashi for recovery, longevity, and protection from adversities.",
        duration: "3 - 4 hours",
        pricePaise: 510000,
        includes: [
            "11,000 authentic Vedic chants by trained Acharyas",
            "Individual family Sankalp & Dashansh Havan",
            "WhatsApp video clips of Sankalp & Purnahuti",
            "Digital completion certificate"
        ],
        excludes: [
            "Prasad box shipping (optional add-on)"
        ],
        prasadAvailable: true,
        prasadFeePaise: 25100,
        cancellationPolicy: "Rescheduling allowed up to 48 hours before commencement."
    },
    {
        id: "puja-mahakal-bhasma-sankalp",
        slug: "mahakal-rudra-shanti",
        templeId: "temple-mahakaleshwar",
        templeSlug: "mahakaleshwar",
        name: "Mahakal Rudra & Kaal Sarp Shanti",
        tag: "Dosha Nivaran",
        desc: "Specialized Ujjain temple-style Kaal Sarp and Graha Shanti Sankalp performed by Ujjain Karmakand Pandits.",
        duration: "60 - 90 mins",
        pricePaise: 310000,
        includes: [
            "Personalized Sankalp with devotee & family names",
            "Kaal Sarp & Navgraha Shanti vidhi",
            "Short video update on WhatsApp"
        ],
        excludes: [
            "Prasad shipping charges (optional add-on)"
        ],
        prasadAvailable: true,
        prasadFeePaise: 29900,
        cancellationPolicy: "Free rescheduling up to 24 hours before the selected slot."
    },
    {
        id: "puja-mahakal-mangal-dosh",
        slug: "ujjain-mangal-dosh-puja",
        templeId: "temple-mahakaleshwar",
        templeSlug: "mahakaleshwar",
        name: "Mangal Dosh Shanti Sankalp",
        tag: "Marriage & Harmony",
        desc: "Traditional Mangal Bhat Pujan inspired ritual in Ujjain to ease Mangal dosha effects and bless marriage prospects.",
        duration: "60 mins",
        pricePaise: 250000,
        includes: [
            "Devotee name & gotra Sankalp",
            "Mangal Shanti mantra jaap & puja",
            "WhatsApp confirmation clip"
        ],
        excludes: [
            "Prasad box courier (optional add-on)"
        ],
        prasadAvailable: true,
        prasadFeePaise: 29900,
        cancellationPolicy: "Free cancellation up to 24 hours prior to puja."
    },
    {
        id: "puja-somnath-laghu-rudra",
        slug: "somnath-laghu-rudra",
        templeId: "temple-somnath",
        templeSlug: "somnath",
        name: "Somnath Bilva & Rudra Puja",
        tag: "Shiva Ritual",
        desc: "Auspicious Somnath-style Bilvapatra Archana and Rudra Sankalp offered for mental peace, prosperity, and family protection.",
        duration: "45 mins",
        pricePaise: 180000,
        includes: [
            "Personalized Sankalp in devotee's name",
            "108 Bilva Patra offering & Rudra Path",
            "WhatsApp confirmation photo/video"
        ],
        excludes: [
            "Prasad courier delivery (optional add-on)"
        ],
        prasadAvailable: true,
        prasadFeePaise: 25100,
        cancellationPolicy: "Full refund up to 24 hours before the scheduled slot."
    },
    {
        id: "puja-tirupati-archana",
        slug: "tirupati-sankalp-archana",
        templeId: "temple-tirupati",
        templeSlug: "sri-venkateswara-tirupati",
        name: "Sri Venkateswara Prosperity Archana",
        tag: "Wealth & Family",
        desc: "Sacred Sahasranama Archana Sankalp seeking Lord Balaji's grace for career growth, financial stability, and family harmony.",
        duration: "45 mins",
        pricePaise: 210000,
        includes: [
            "Individual & family Sankalp with gotra",
            "Vishnu Sahasranama Archana chanting",
            "Digital confirmation & blessings message"
        ],
        excludes: [
            "Temple laddu/dry prasad courier (optional add-on)",
            "Official TTD darshan tickets"
        ],
        prasadAvailable: true,
        prasadFeePaise: 30100,
        cancellationPolicy: "Free rescheduling up to 24 hours before the scheduled slot."
    },
    {
        id: "puja-siddhivinayak-archana",
        slug: "siddhivinayak-ganesh-archana",
        templeId: "temple-siddhivinayak",
        templeSlug: "siddhivinayak",
        name: "Siddhivinayak Sankalp & Durva Archana",
        tag: "New Beginnings",
        desc: "Auspicious Ganesh Archana performed with 21 Durva grass strands to remove hurdles before exams, business launches, or major milestones.",
        duration: "30 - 45 mins",
        pricePaise: 150000,
        includes: [
            "Personalized Sankalp with devotee name & purpose",
            "Ganesh Atharvashirsha & Durva Archana",
            "WhatsApp confirmation clip"
        ],
        excludes: [
            "Prasad box delivery (optional add-on)"
        ],
        prasadAvailable: true,
        prasadFeePaise: 20100,
        cancellationPolicy: "Free cancellation up to 24 hours before the scheduled slot."
    },
    {
        id: "puja-meenakshi-kumkum",
        slug: "meenakshi-kumkum-archana",
        templeId: "temple-meenakshi",
        templeSlug: "meenakshi-amman",
        name: "Meenakshi Devi Kumkum Archanai",
        tag: "Devi Grace",
        desc: "Sacred Lalitha Sahasranama Kumkum Archanai invoking Goddess Meenakshi for marital bliss, inner strength, and household wellbeing.",
        duration: "45 mins",
        pricePaise: 165000,
        includes: [
            "Individual Sankalp with nakshatra/gotra",
            "Devi Kumkum Archanai recitation",
            "WhatsApp photo/video update"
        ],
        excludes: [
            "Energized kumkum prasad courier (optional add-on)"
        ],
        prasadAvailable: true,
        prasadFeePaise: 25100,
        cancellationPolicy: "Free cancellation up to 24 hours before the scheduled slot."
    }
];
