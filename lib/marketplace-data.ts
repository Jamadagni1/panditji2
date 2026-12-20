export type ServiceType = "online" | "offline" | "both";

export type CategoryItem = {
    slug: string;
    name: string;
    desc: string;
    icon: string;
    href: string;
};

export type ServiceItem = {
    id: string;
    slug: string;
    category: string;
    name: string;
    tag: string;
    desc: string;
    duration: string;
    pricePaise: number;
    cities: string[];
    languages: string[];
    serviceType: ServiceType;
    includes: string[];
    excludes: string[];
    samagriProvider: string;
    providerName: string;
    rating: number;
    cancellationPolicy: string;
    bookingHref: string;
};

export type EventItem = {
    id: string;
    slug: string;
    name: string;
    eventType: string;
    city: string;
    venue: string;
    eventDate: string;
    desc: string;
    duration: string;
    pricePaise: number;
    organizer: string;
};

export type PilgrimagePackage = {
    id: string;
    slug: string;
    name: string;
    templeCity: string;
    state: string;
    durationDays: number;
    pricePaise: number;
    includes: string[];
    excludes: string[];
    desc: string;
};

export type CouponRule = {
    code: string;
    discountType: "percent" | "flat";
    discountValue: number;
    minOrderPaise: number;
    maxDiscountPaise: number | null;
    active: boolean;
    expiresAt?: string | null;
};

export type BookingTrackStep = {
    key:
        | "requested"
        | "payment_confirmed"
        | "provider_assigned"
        | "accepted"
        | "scheduled"
        | "completed"
        | "cancelled";
    label: string;
    desc: string;
};

export type SeoLandingPage = {
    slug: string;
    title: string;
    h1: string;
    metaDescription: string;
    city: string;
    serviceName: string;
    serviceCategory: string;
    startingPricePaise: number;
    duration: string;
    intro: string;
    highlights: string[];
    ctaHref: string;
    ctaLabel: string;
    faqs: { q: string; a: string }[];
};

export type FaqItem = {
    q: string;
    a: string;
    category: string;
};

export const VENDOR_CATEGORIES: string[] = [
    "Pandit",
    "Astrologer",
    "Temple",
    "Yoga Trainer",
    "Religious Teacher",
    "Puja Product Seller",
    "Event Organizer",
    "Pilgrimage Operator"
];

export const ALL_CATEGORIES: CategoryItem[] = [
    {
        slug: "pandit",
        name: "Pandit Booking",
        desc: "Verified Vedic Pandits for Griha Pravesh, Satyanarayan Katha, Rudrabhishek, Havan, and Sanskaars at your home.",
        icon: "fas fa-hands-praying",
        href: "/pandit-booking"
    },
    {
        slug: "online_puja",
        name: "Online Puja",
        desc: "Join live-guided Vedic rituals performed by experienced Acharyas with personalized name and gotra Sankalp.",
        icon: "fas fa-laptop-house",
        href: "/online-puja"
    },
    {
        slug: "temple_puja",
        name: "Temple Puja",
        desc: "Book authentic Sankalp Archana and Dosha Nivaran pujas at revered Jyotirlingas and iconic temples with Prasad option.",
        icon: "fas fa-gopuram",
        href: "/online-puja"
    },
    {
        slug: "astrology",
        name: "Astrology",
        desc: "Private Vedic Jyotish consultations for career, marriage, health, Vastu guidance, and muhurat selection.",
        icon: "fas fa-star-and-crescent",
        href: "/services?category=astrology"
    },
    {
        slug: "kundli",
        name: "Kundli Matching",
        desc: "Detailed Janam Patri analysis and Ashtakoot Guna Milan for marriage compatibility with complete privacy.",
        icon: "fas fa-scroll",
        href: "/kundli-matching"
    },
    {
        slug: "samagri",
        name: "Puja Samagri",
        desc: "Pure, curated puja kits, brass idols, incense, havan herbs, and festival essentials delivered to your doorstep.",
        icon: "fas fa-mortar-pestle",
        href: "/samagri"
    },
    {
        slug: "events",
        name: "Religious Events",
        desc: "Organize Ramkatha, Shrimad Bhagwat, Sundarkand, Shiv Puran, bhajan sandhya, and community satsangs.",
        icon: "fas fa-calendar-days",
        href: "/events"
    },
    {
        slug: "pilgrimage",
        name: "Pilgrimage",
        desc: "Curated Kashi, Ayodhya, Ujjain, Char Dham, and Tirupati yatra packages with guided darshan assistance.",
        icon: "fas fa-route",
        href: "/pilgrimage"
    },
    {
        slug: "courses",
        name: "Religious Courses",
        desc: "Structured online learning for Bhagavad Gita, Sanskrit chanting, stotras, and Sanatana Dharma fundamentals.",
        icon: "fas fa-book-open",
        href: "/services?category=courses"
    },
    {
        slug: "yoga",
        name: "Yoga",
        desc: "Traditional Hatha Yoga, Pranayama, and guided Dhyana sessions by certified Indian yoga acharyas.",
        icon: "fas fa-spa",
        href: "/services?category=yoga"
    }
];

export const FALLBACK_SERVICES: ServiceItem[] = [
    {
        id: "svc-griha-pravesh",
        slug: "griha-pravesh-puja",
        category: "pandit",
        name: "Griha Pravesh Puja",
        tag: "Home & Vastu",
        desc: "Complete Vedic housewarming ceremony including Ganesh Puja, Kalash Sthapana, Vastu Shanti, Navgraha Puja, and Havan.",
        duration: "3 - 4 hours",
        pricePaise: 510000,
        cities: ["Delhi NCR", "Mumbai", "Hyderabad", "Bengaluru", "Pune", "Varanasi", "Jaipur"],
        languages: ["Hindi", "Sanskrit", "English", "Telugu", "Marathi"],
        serviceType: "offline",
        includes: [
            "Verified Vedic Pandit visit at your residence",
            "Ganesh Puja, Kalash Sthapana, and Vastu Shanti",
            "Navgraha Puja, Havan, and Purnahuti",
            "Auspicious Griha Pravesh Sankalp and Aarti"
        ],
        excludes: [
            "Puja Samagri (optional add-on kit available)",
            "Fresh flowers, fruits, milk, and sweets",
            "Prasad distribution containers"
        ],
        samagriProvider: "Host can provide locally or opt for our verified Pandit Samagri kit add-on.",
        providerName: "Kashi Vedic Karmakand Guild",
        rating: 4.9,
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot.",
        bookingHref: "/pandit-booking"
    },
    {
        id: "svc-satyanarayan-katha",
        slug: "satyanarayan-katha",
        category: "pandit",
        name: "Satyanarayan Vrat Katha",
        tag: "Katha & Vrat",
        desc: "Sacred Lord Vishnu puja and five-chapter Satyanarayan Katha recited for gratitude, harmony, and new beginnings.",
        duration: "2 - 2.5 hours",
        pricePaise: 250000,
        cities: ["Delhi NCR", "Mumbai", "Hyderabad", "Bengaluru", "Ahmedabad", "Kolkata", "Lucknow"],
        languages: ["Hindi", "Sanskrit", "Gujarati", "Bengali", "Marathi"],
        serviceType: "both",
        includes: [
            "Qualified Pandit for full Katha and Puja vidhi",
            "Ganesh, Kalash, and Navgraha invocation",
            "Five-chapter Satyanarayan Katha recitation",
            "Aarti and family Ashirvad"
        ],
        excludes: [
            "Panchamrit and Sooji Halwa / Panjiri Prasad",
            "Fresh fruits, flowers, and tulsi leaves"
        ],
        samagriProvider: "Optional Samagri kit available; host prepares Panchamrit and Prasad.",
        providerName: "Verified Sanatan Acharyas",
        rating: 4.8,
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot.",
        bookingHref: "/pandit-booking"
    },
    {
        id: "svc-rudrabhishek",
        slug: "rudrabhishek-shiva-puja",
        category: "pandit",
        name: "Rudrabhishek Puja",
        tag: "Shiva Ritual",
        desc: "Vedic Rudrashtadhyayi chanting and sacred Shiva Abhishek for wellbeing, peace, and spiritual upliftment.",
        duration: "1.5 - 2 hours",
        pricePaise: 310000,
        cities: ["Varanasi", "Ujjain", "Delhi NCR", "Hyderabad", "Mumbai", "Prayagraj"],
        languages: ["Hindi", "Sanskrit", "Telugu", "English"],
        serviceType: "both",
        includes: [
            "Shukla Yajurveda trained Acharya",
            "Personalized Sankalp and Shiva Aavahan",
            "Full Rudrabhishek chanting",
            "Bhasma Aarti and Ashirvad"
        ],
        excludes: [
            "Milk, curd, ghee, honey, sugarcane juice, and bilva leaves",
            "Shivling setup"
        ],
        samagriProvider: "Host arranges Panchamrit liquids and bilva leaves; Samagri checklist provided.",
        providerName: "Shri Rudra Vedic Parishad",
        rating: 4.9,
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot.",
        bookingHref: "/pandit-booking"
    },
    {
        id: "svc-kashi-online-puja",
        slug: "kashi-vishwanath-online-sankalp",
        category: "online_puja",
        name: "Kashi Vishwanath Online Rudrabhishek",
        tag: "Live Sankalp",
        desc: "Personalized Rudrabhishek performed in your name and gotra by Kashi Vedic Acharyas with WhatsApp video update.",
        duration: "45 - 60 mins",
        pricePaise: 210000,
        cities: ["Online", "Varanasi"],
        languages: ["Hindi", "Sanskrit", "English"],
        serviceType: "online",
        includes: [
            "Personalized Sankalp with devotee name and gotra",
            "Complete chanting by verified Kashi Acharya",
            "Short video confirmation clip on WhatsApp",
            "Digital Sankalp receipt"
        ],
        excludes: [
            "Prasad courier shipping (optional add-on ₹251)"
        ],
        samagriProvider: "Included — all temple puja samagri is arranged by our Kashi priest team.",
        providerName: "Kashi Dham Temple Seva",
        rating: 4.9,
        cancellationPolicy: "Full refund or free reschedule up to 24 hours prior to puja date.",
        bookingHref: "/online-puja"
    },
    {
        id: "svc-mahakal-temple-puja",
        slug: "mahakal-kaal-sarp-shanti",
        category: "temple_puja",
        name: "Ujjain Mahakal Kaal Sarp Shanti",
        tag: "Temple Puja",
        desc: "Traditional Ujjain temple-style Kaal Sarp and Graha Shanti Sankalp performed by experienced Karmakand priests.",
        duration: "60 - 90 mins",
        pricePaise: 310000,
        cities: ["Online", "Ujjain"],
        languages: ["Hindi", "Sanskrit"],
        serviceType: "online",
        includes: [
            "Individual & family Sankalp chanting",
            "Kaal Sarp & Navgraha Shanti vidhi",
            "WhatsApp confirmation video clip"
        ],
        excludes: [
            "Prasad box delivery (optional add-on ₹299)"
        ],
        samagriProvider: "Included — temple puja samagri is provided by the assigned Ujjain pandit.",
        providerName: "Avanti Jyotirlinga Seva Team",
        rating: 4.8,
        cancellationPolicy: "Free rescheduling up to 24 hours before the selected slot.",
        bookingHref: "/online-puja"
    },
    {
        id: "svc-vedic-astrology",
        slug: "vedic-astrology-consultation",
        category: "astrology",
        name: "Vedic Astrology Consultation (30 Mins)",
        tag: "1-on-1 Call",
        desc: "Personal Jyotish consultation covering career, finance, marriage timing, health trends, and practical Vedic remedies.",
        duration: "30 mins",
        pricePaise: 79900,
        cities: ["Online", "Delhi NCR", "Mumbai", "Jaipur", "Hyderabad", "Bengaluru"],
        languages: ["Hindi", "English", "Sanskrit", "Gujarati", "Telugu"],
        serviceType: "online",
        includes: [
            "30-minute private phone or video consultation",
            "Janam Kundli planetary & dasha review",
            "Up to 3 focused personal questions answered",
            "Actionable remedy summary over WhatsApp"
        ],
        excludes: [
            "Gemstone purchase cost",
            "In-person home Vastu visit"
        ],
        samagriProvider: "Not applicable — digital consultation service.",
        providerName: "Acharya Devendra Shastri & Panel",
        rating: 4.8,
        cancellationPolicy: "Free reschedule up to 6 hours before your consultation slot.",
        bookingHref: "/kundli-matching"
    },
    {
        id: "svc-kundli-matching",
        slug: "kundli-marriage-matching",
        category: "kundli",
        name: "Kundli Matching (Ashtakoot Guna Milan)",
        tag: "Marriage",
        desc: "Confidential horoscope compatibility report analyzing Guna Milan, Mangal Dosha, Nadi, and dasha alignment for marriage.",
        duration: "45 mins",
        pricePaise: 99900,
        cities: ["Online"],
        languages: ["Hindi", "English", "Marathi", "Telugu", "Tamil"],
        serviceType: "online",
        includes: [
            "Detailed Ashtakoot 36-Guna compatibility analysis",
            "Mangal, Bhakoot & Nadi dosha evaluation",
            "1-on-1 explanation call with senior Jyotishi",
            "Strict privacy — birth data used only with consent"
        ],
        excludes: [
            "Dosha Nivaran puja cost (booked separately if recommended)"
        ],
        samagriProvider: "Not applicable — digital report & consultation.",
        providerName: "Sanatan Jyotish Peeth",
        rating: 4.9,
        cancellationPolicy: "Full refund if cancelled before report preparation begins.",
        bookingHref: "/kundli-matching"
    },
    {
        id: "svc-samagri-kit",
        slug: "complete-havan-puja-samagri-kit",
        category: "samagri",
        name: "Complete Griha Pravesh & Havan Samagri Kit",
        tag: "Pure Samagri",
        desc: "Curated 32-item Vedic samagri box with pure cow ghee, havan samidha, camphor, roli, kalawa, supari, and incense.",
        duration: "2 - 4 days delivery",
        pricePaise: 149900,
        cities: ["Delhi NCR", "Mumbai", "Hyderabad", "Bengaluru", "Pune", "Jaipur", "Ahmedabad", "Kolkata"],
        languages: ["Hindi", "English"],
        serviceType: "offline",
        includes: [
            "32 pure ritual items packed hygienically",
            "Printed bilingual puja checklist",
            "Moisture-sealed herbal havan samagri"
        ],
        excludes: [
            "Perishables (fresh flowers, fruits, milk, betel leaves)"
        ],
        samagriProvider: "Supplied directly by verified Sanatan Marketplace sellers.",
        providerName: "Shubh Samagri Kendra",
        rating: 4.7,
        cancellationPolicy: "Cancellable before dispatch; damaged items replaced within 7 days.",
        bookingHref: "/samagri"
    },
    {
        id: "svc-sundarkand-event",
        slug: "sundarkand-path-group-event",
        category: "events",
        name: "Musical Sundarkand Path & Bhajan Sandhya",
        tag: "Katha & Bhajan",
        desc: "Devotional group recitation of Shri Sundarkand with harmonium, dholak, and uplifting Hanuman bhajans for home or society.",
        duration: "3 hours",
        pricePaise: 1100000,
        cities: ["Delhi NCR", "Mumbai", "Jaipur", "Lucknow", "Pune", "Hyderabad"],
        languages: ["Hindi", "Sanskrit"],
        serviceType: "offline",
        includes: [
            "5-member devotional mandali with lead singer",
            "Traditional instruments (harmonium, dholak, manjira)",
            "Hanuman Aarti and Sankalp"
        ],
        excludes: [
            "Sound system / mic setup for large gatherings (>50 guests)",
            "Prasad and seating arrangements"
        ],
        samagriProvider: "Basic puja thali checklist shared with host prior to event.",
        providerName: "Shri Hanumat Bhajan Mandali",
        rating: 4.9,
        cancellationPolicy: "Free reschedule up to 72 hours before event date.",
        bookingHref: "/events"
    },
    {
        id: "svc-kashi-ayodhya-yatra",
        slug: "kashi-ayodhya-prayagraj-yatra",
        category: "pilgrimage",
        name: "Kashi – Ayodhya – Prayagraj Spiritual Yatra",
        tag: "4 Days / 3 Nights",
        desc: "Guided pilgrimage covering Shri Kashi Vishwanath, Ganga Aarti, Triveni Sangam, and Shri Ram Janmabhoomi Darshan.",
        duration: "4 days",
        pricePaise: 1450000,
        cities: ["Varanasi", "Ayodhya", "Prayagraj"],
        languages: ["Hindi", "English", "Gujarati", "Marathi", "Telugu"],
        serviceType: "offline",
        includes: [
            "Clean AC accommodation (twin sharing)",
            "Daily vegetarian sattvik breakfast & dinner",
            "Local AC transfers and experienced yatra coordinator",
            "Assisted Ganga Aarti & temple orientation"
        ],
        excludes: [
            "Train / flight tickets to Varanasi",
            "Personal expenses, donations, and special VIP darshan fees"
        ],
        samagriProvider: "Basic puja assistance available with local yatra guide.",
        providerName: "Tirtha Yatra Seva Partners",
        rating: 4.8,
        cancellationPolicy: "75% refund up to 7 days before departure; 50% within 3-6 days.",
        bookingHref: "/pilgrimage"
    },
    {
        id: "svc-gita-course",
        slug: "bhagavad-gita-foundations-course",
        category: "courses",
        name: "Bhagavad Gita & Daily Sloka Learning",
        tag: "8-Week Batch",
        desc: "Interactive live online sessions exploring practical wisdom from the Bhagavad Gita and correct Sanskrit pronunciation.",
        duration: "8 weeks (16 sessions)",
        pricePaise: 249900,
        cities: ["Online"],
        languages: ["Hindi", "English", "Sanskrit"],
        serviceType: "online",
        includes: [
            "16 live interactive online classes",
            "PDF notes with transliteration and meaning",
            "Session recordings for 6 months",
            "Completion certificate"
        ],
        excludes: [
            "Printed hardcopy Gita book"
        ],
        samagriProvider: "Digital study material included.",
        providerName: "Vedanta Shiksha Academy",
        rating: 4.9,
        cancellationPolicy: "Full refund within 48 hours of first live session.",
        bookingHref: "/services/bhagavad-gita-foundations-course"
    },
    {
        id: "svc-hatha-yoga",
        slug: "traditional-hatha-yoga-pranayama",
        category: "yoga",
        name: "Traditional Hatha Yoga & Pranayama (12 Sessions)",
        tag: "Wellness",
        desc: "Live guided morning sessions combining classical asanas, Surya Namaskar, Anulom-Vilom, and calming Dhyana practice.",
        duration: "1 month (12 sessions)",
        pricePaise: 199900,
        cities: ["Online", "Bengaluru", "Pune", "Delhi NCR", "Mumbai"],
        languages: ["Hindi", "English"],
        serviceType: "both",
        includes: [
            "12 guided 60-minute live sessions",
            "Posture correction & breathing basics",
            "Daily home-practice routine guide"
        ],
        excludes: [
            "Yoga mat and personal props"
        ],
        samagriProvider: "Participants use their own yoga mat.",
        providerName: "Rishikesh Yog Sadhana Collective",
        rating: 4.8,
        cancellationPolicy: "Reschedule batch or full refund up to 24 hours before start.",
        bookingHref: "/services/traditional-hatha-yoga-pranayama"
    }
];

export const FALLBACK_EVENTS: EventItem[] = [
    {
        id: "evt-ramkatha-ayodhya",
        slug: "shri-ramkatha-saptah",
        name: "Shri Ramkatha (7-Day Devotional Discourse)",
        eventType: "Ramkatha",
        city: "Ayodhya",
        venue: "Residential / Community Pandal or Temple Hall",
        eventDate: "2027-01-15",
        desc: "Soulful seven-day Ramcharitmanas Katha led by learned Vyas Ji with traditional bhajan accompaniment and daily aarti.",
        duration: "7 days (3 hrs/day)",
        pricePaise: 5100000,
        organizer: "Avadh Katha Samiti"
    },
    {
        id: "evt-bhagwat-katha",
        slug: "shrimad-bhagwat-katha-saptah",
        name: "Shrimad Bhagwat Katha Saptah",
        eventType: "Bhagwat Katha",
        city: "Delhi NCR",
        venue: "Host Venue / Society Lawn",
        eventDate: "2027-02-02",
        desc: "Complete seven-day Shrimad Bhagwat Mahapuran discourse covering Krishna Leela, Gajendra Moksha, and Sudama Charitra.",
        duration: "7 days (4 hrs/day)",
        pricePaise: 6500000,
        organizer: "Vrindavan Vyas Parishad"
    },
    {
        id: "evt-sundarkand-mumbai",
        slug: "musical-sundarkand-path",
        name: "Musical Sundarkand Path & Hanuman Chalisa",
        eventType: "Sundarkand",
        city: "Mumbai",
        venue: "Home / Residential Complex",
        eventDate: "2027-01-24",
        desc: "Energetic devotional Sundarkand recitation with harmonium, dholak, and collective Hanuman Chalisa chanting.",
        duration: "3 hours",
        pricePaise: 1100000,
        organizer: "Shri Hanumat Bhajan Mandali"
    },
    {
        id: "evt-shiv-puran-ujjain",
        slug: "shri-shiv-mahapuran-katha",
        name: "Shri Shiv Mahapuran Katha",
        eventType: "Shiv Puran",
        city: "Ujjain",
        venue: "Temple Courtyard / Community Hall",
        eventDate: "2027-03-04",
        desc: "Auspicious Mahashivratri-season Shiv Mahapuran katha celebrating Jyotirlinga glories, Shiva Parvati Vivah, and Rudra grace.",
        duration: "5 days (3 hrs/day)",
        pricePaise: 4100000,
        organizer: "Mahakal Katha Mandal"
    },
    {
        id: "evt-satsang-hyderabad",
        slug: "bhajan-sandhya-satsang",
        name: "Bhajan Sandhya & Family Satsang",
        eventType: "Satsang",
        city: "Hyderabad",
        venue: "Home / Banquet Hall",
        eventDate: "2027-01-30",
        desc: "Serene evening of classical bhajans, kirtan, brief spiritual pravachan, and concluding Maha Aarti for families and corporates.",
        duration: "2.5 hours",
        pricePaise: 1450000,
        organizer: "Sanatan Kirtan Ensemble"
    },
    {
        id: "evt-festival-mahotsav",
        slug: "navratri-diwali-festival-mahotsav",
        name: "Navratri / Diwali Community Mahotsav Setup",
        eventType: "Festival Event",
        city: "Jaipur",
        venue: "Society Clubhouse / Grounds",
        eventDate: "2027-04-08",
        desc: "End-to-end festival ritual coordination including Pandit team, Kalash Sthapana, Maha Aarti, and group Havan management.",
        duration: "Full day",
        pricePaise: 2500000,
        organizer: "Utsav Vedic Organizers"
    }
];

export const FALLBACK_PILGRIMAGE: PilgrimagePackage[] = [
    {
        id: "pil-kashi-ayodhya",
        slug: "kashi-ayodhya-prayagraj-yatra",
        name: "Kashi – Ayodhya – Prayagraj Yatra",
        templeCity: "Varanasi, Ayodhya & Prayagraj",
        state: "Uttar Pradesh",
        durationDays: 4,
        pricePaise: 1450000,
        includes: [
            "3 nights AC hotel accommodation (twin sharing)",
            "Daily vegetarian breakfast & dinner",
            "AC vehicle transfers & local guide",
            "Kashi Vishwanath, Ganga Aarti & Ram Mandir orientation"
        ],
        excludes: [
            "Train or airfare to starting city",
            "Personal donations, VIP tickets, and lunch"
        ],
        desc: "Experience the sacred triangle of Uttar Pradesh with serene Ganga Aarti, Triveni Sangam bath, and Shri Ram Janmabhoomi darshan."
    },
    {
        id: "pil-ujjain-omkareshwar",
        slug: "ujjain-omkareshwar-jyotirlinga",
        name: "Ujjain Mahakal & Omkareshwar Jyotirlinga",
        templeCity: "Ujjain & Omkareshwar",
        state: "Madhya Pradesh",
        durationDays: 3,
        pricePaise: 990000,
        includes: [
            "2 nights comfortable hotel stay",
            "Pure vegetarian breakfast & dinner",
            "AC cab for Ujjain local & Omkareshwar",
            "Guided Narmada ghat aarti"
        ],
        excludes: [
            "Bhasma Aarti official temple pass fee",
            "Flights/trains and personal expenses"
        ],
        desc: "Visit two sacred Shiva Jyotirlingas on the banks of Shipra and Narmada with smooth temple coordination."
    },
    {
        id: "pil-char-dham",
        slug: "char-dham-yatra-uttarakhand",
        name: "Uttarakhand Char Dham Sacred Yatra",
        templeCity: "Yamunotri, Gangotri, Kedarnath & Badrinath",
        state: "Uttarakhand",
        durationDays: 10,
        pricePaise: 3250000,
        includes: [
            "9 nights clean mountain lodges/hotels",
            "Daily breakfast & dinner (pure veg)",
            "Dedicated mountain transport from Haridwar",
            "Yatra registration guidance & tour leader"
        ],
        excludes: [
            "Helicopter, pony, or palki charges",
            "Travel insurance & personal winter gear"
        ],
        desc: "Well-paced Himalayan pilgrimage across all four holy shrines with senior-friendly itinerary guidance."
    },
    {
        id: "pil-tirupati-kanchi",
        slug: "tirupati-srikalahasti-darshan",
        name: "Tirupati Balaji & Srikalahasti Tour",
        templeCity: "Tirupati & Srikalahasti",
        state: "Andhra Pradesh",
        durationDays: 2,
        pricePaise: 750000,
        includes: [
            "1 night hotel stay near Tirupati",
            "AC cab for Tirumala, Padmavathi & Srikalahasti",
            "Daily South Indian veg breakfast",
            "Darshan timing coordination"
        ],
        excludes: [
            "Official TTD Special Entry Darshan ticket",
            "Air/train fare and lunch/dinner"
        ],
        desc: "Focused two-day spiritual getaway seeking blessings of Lord Venkateswara, Goddess Padmavathi, and Vayu Linga."
    },
    {
        id: "pil-somnath-dwarka",
        slug: "somnath-dwarka-nageshwar-yatra",
        name: "Somnath – Dwarka – Nageshwar Yatra",
        templeCity: "Somnath & Dwarka",
        state: "Gujarat",
        durationDays: 4,
        pricePaise: 1380000,
        includes: [
            "3 nights AC hotel stay",
            "Pure veg sattvik breakfast & dinner",
            "AC private transfer across Porbandar, Dwarka & Somnath",
            "Local temple tour escort"
        ],
        excludes: [
            "Train/flight tickets to Rajkot or Ahmedabad",
            "Boat ferry charges to Bet Dwarka"
        ],
        desc: "Journey across two revered Jyotirlingas and Lord Krishna's sacred coastal kingdom of Dwarkadhish."
    },
    {
        id: "pil-rameshwaram-madurai",
        slug: "madurai-rameshwaram-kanyakumari",
        name: "Madurai – Rameshwaram – Kanyakumari",
        templeCity: "Madurai, Rameshwaram & Kanyakumari",
        state: "Tamil Nadu",
        durationDays: 4,
        pricePaise: 1520000,
        includes: [
            "3 nights AC hotel stay",
            "Vegetarian breakfast & dinner",
            "AC coach/cab transfers between all three cities",
            "Guidance for 22 sacred Theertham wells"
        ],
        excludes: [
            "Air/train travel to Madurai",
            "Entry tickets and personal shopping"
        ],
        desc: "South India's iconic pilgrimage combining Meenakshi Amman Temple, Ramanathaswamy Jyotirlinga, and Vivekananda Rock."
    }
];

export const FALLBACK_COUPONS: CouponRule[] = [
    {
        code: "SANATAN10",
        discountType: "percent",
        discountValue: 10,
        minOrderPaise: 50000,
        maxDiscountPaise: 50000,
        active: true,
        expiresAt: null
    },
    {
        code: "PUJA101",
        discountType: "flat",
        discountValue: 10100,
        minOrderPaise: 99900,
        maxDiscountPaise: null,
        active: true,
        expiresAt: null
    }
];

export const COMMISSION_DEFAULTS: Record<string, number> = {
    pandit: 15,
    online_puja: 15,
    astrology: 20,
    samagri: 15,
    events: 15,
    pilgrimage: 12,
    courses: 15,
    yoga: 15
};

export function evaluateCouponRule(
    rule: CouponRule | null | undefined,
    subtotalPaise: number,
    nowMs = Date.now()
): { valid: boolean; discountPaise: number; message: string } {
    if (!rule || !rule.active) {
        return { valid: false, discountPaise: 0, message: "Invalid or inactive coupon code." };
    }
    if (rule.expiresAt) {
        const expMs = Date.parse(rule.expiresAt);
        if (!Number.isNaN(expMs) && expMs < nowMs) {
            return { valid: false, discountPaise: 0, message: "This coupon code has expired." };
        }
    }
    if (subtotalPaise < rule.minOrderPaise) {
        const minRupees = Math.ceil(rule.minOrderPaise / 100);
        return {
            valid: false,
            discountPaise: 0,
            message: `Minimum order of ₹${minRupees} required for ${rule.code}.`
        };
    }
    let discount =
        rule.discountType === "percent"
            ? Math.round((subtotalPaise * rule.discountValue) / 100)
            : rule.discountValue;
    if (rule.maxDiscountPaise !== null && rule.maxDiscountPaise >= 0) {
        discount = Math.min(discount, rule.maxDiscountPaise);
    }
    discount = Math.max(0, Math.min(discount, subtotalPaise));
    return {
        valid: true,
        discountPaise: discount,
        message: `Coupon ${rule.code} applied (saved ₹${Math.round(discount / 100)}).`
    };
}

export const BOOKING_TRACK_STEPS: BookingTrackStep[] = [
    {
        key: "requested",
        label: "Booking Requested",
        desc: "Your request has been received and logged in our system."
    },
    {
        key: "payment_confirmed",
        label: "Payment Confirmed",
        desc: "Payment or booking advance has been verified."
    },
    {
        key: "provider_assigned",
        label: "Provider Assigned",
        desc: "A verified Pandit, temple priest, or provider has been assigned."
    },
    {
        key: "accepted",
        label: "Accepted",
        desc: "The assigned service provider has confirmed availability."
    },
    {
        key: "scheduled",
        label: "Service Scheduled",
        desc: "Date, time slot, and checklist are finalized for your ritual."
    },
    {
        key: "completed",
        label: "Service Completed",
        desc: "The ritual or service has been completed successfully."
    },
    {
        key: "cancelled",
        label: "Cancelled / Refund Initiated",
        desc: "Booking cancelled; eligible refund is processed per policy."
    }
];

export const SEO_LANDING_PAGES: SeoLandingPage[] = [
    {
        slug: "pandit-for-griha-pravesh-in-delhi",
        title: "Book Verified Pandit for Griha Pravesh in Delhi NCR",
        h1: "Pandit for Griha Pravesh Puja in Delhi NCR",
        metaDescription: "Book experienced, verified Vedic Pandits in Delhi, Noida, and Gurugram for Griha Pravesh, Vastu Shanti, and Havan with optional Samagri kit.",
        city: "Delhi NCR",
        serviceName: "Griha Pravesh Puja",
        serviceCategory: "pandit",
        startingPricePaise: 510000,
        duration: "3 - 4 hours",
        intro: "Moving into a new home in Delhi, Noida, Greater Noida, or Gurugram? Book a verified Vedic Pandit trained in Ganesh Puja, Kalash Sthapana, Vastu Shanti, Navgraha Puja, and Havan according to your family tradition.",
        highlights: [
            "Verified Pandits across Delhi, Noida, Gurugram, Faridabad & Ghaziabad",
            "Choice of Hindi, Sanskrit, Maithili, Punjabi, or South Indian rituals",
            "Optional complete Puja Samagri kit with printed checklist",
            "Transparent starting Dakshina & easy rescheduling"
        ],
        ctaHref: "/pandit-booking",
        ctaLabel: "Book Pandit in Delhi NCR",
        faqs: [
            { q: "Do Pandits cover Noida and Gurugram?", a: "Yes, our verified Pandits serve all areas of Delhi NCR including Noida, Greater Noida, Gurugram, Ghaziabad, and Faridabad." },
            { q: "Is Samagri included in Griha Pravesh booking?", a: "You can choose 'Yes' for Samagri during booking to get a kit arranged, or receive a checklist to buy locally." }
        ]
    },
    {
        slug: "pandit-for-satyanarayan-puja-in-mumbai",
        title: "Book Pandit for Satyanarayan Puja in Mumbai",
        h1: "Pandit for Satyanarayan Puja in Mumbai",
        metaDescription: "Schedule a verified Pandit in Mumbai, Thane, and Navi Mumbai for Satyanarayan Vrat Katha in Hindi, Marathi, Gujarati, or Sanskrit.",
        city: "Mumbai",
        serviceName: "Satyanarayan Vrat Katha",
        serviceCategory: "pandit",
        startingPricePaise: 250000,
        duration: "2 - 2.5 hours",
        intro: "Celebrate gratitude, new milestones, and auspicious Purnima days in Mumbai with an experienced Pandit for complete five-chapter Satyanarayan Katha, Ganesh Puja, and Aarti.",
        highlights: [
            "Serving South Mumbai, Suburbs, Thane & Navi Mumbai",
            "Available in Hindi, Marathi, Gujarati, and Sanskrit",
            "Clear Panchamrit & Prasad preparation guide shared beforehand",
            "Verified, punctual Acharyas with transparent pricing"
        ],
        ctaHref: "/pandit-booking",
        ctaLabel: "Book Pandit in Mumbai",
        faqs: [
            { q: "Can we book Satyanarayan Katha in Marathi or Gujarati?", a: "Yes, select your preferred language directly in the Pandit Booking dropdown." },
            { q: "How early should I book?", a: "We recommend booking 2–3 days in advance, especially for Purnima and Ekadashi dates." }
        ]
    },
    {
        slug: "pandit-for-rudrabhishek-in-hyderabad",
        title: "Book Pandit for Rudrabhishek in Hyderabad",
        h1: "Pandit for Rudrabhishek Puja in Hyderabad",
        metaDescription: "Book Vedic Acharyas in Hyderabad for Rudrabhishek, Maha Mrityunjaya Jaap, and Shiva Puja in Telugu, Hindi, or Sanskrit.",
        city: "Hyderabad",
        serviceName: "Rudrabhishek Puja",
        serviceCategory: "pandit",
        startingPricePaise: 310000,
        duration: "1.5 - 2 hours",
        intro: "Invite auspicious Shiva blessings into your Hyderabad home or office with authentic Rudrashtadhyayi chanting by Acharyas trained in traditional Vedic pathshalas.",
        highlights: [
            "Serving Banjara Hills, Jubilee Hills, Gachibowli, Madhapur & Secunderabad",
            "Telugu, Hindi, Sanskrit, and English-speaking Pandits",
            "Detailed Panchamrit & Bilva patra preparation list",
            "Ideal for Shravan, Pradosh, Monday, or Mahashivratri"
        ],
        ctaHref: "/pandit-booking",
        ctaLabel: "Book Rudrabhishek in Hyderabad",
        faqs: [
            { q: "Are Telugu-speaking Pandits available in Hyderabad?", a: "Yes, you can filter and choose Telugu, Hindi, Sanskrit, or Kannada speakers." },
            { q: "Can Rudrabhishek be performed on any weekday?", a: "Yes, Mondays, Pradosh, and Shivratri are especially auspicious, though any good muhurat works." }
        ]
    },
    {
        slug: "online-puja-booking",
        title: "Online Puja & Temple Sankalp Booking Across India",
        h1: "Online Puja & Temple Sankalp Booking",
        metaDescription: "Book personalized online pujas and temple Sankalp rituals at Kashi Vishwanath, Ujjain Mahakal, Somnath, Tirupati, and Siddhivinayak with Prasad option.",
        city: "Online / Pan-India",
        serviceName: "Online & Temple Puja",
        serviceCategory: "online_puja",
        startingPricePaise: 150000,
        duration: "30 - 90 mins",
        intro: "Participate in sacred Vedic rituals from anywhere in India or abroad. Choose your temple, submit devotee name, gotra, and sankalp details, and receive confirmation updates plus optional Prasad delivery.",
        highlights: [
            "Revered temples including Kashi, Ujjain, Somnath, Tirupati, Mumbai & Madurai",
            "Personalized name & gotra Sankalp by temple priests",
            "Short WhatsApp video/photo confirmation clip",
            "Optional temple Prasad courier right to your doorstep"
        ],
        ctaHref: "/online-puja",
        ctaLabel: "Book Online Puja",
        faqs: [
            { q: "Is Prasad delivered internationally or across India?", a: "Prasad courier is currently available across serviceable Indian pincodes." },
            { q: "Will I receive proof of puja completion?", a: "Yes, a short WhatsApp video/photo confirmation clip is shared once the Sankalp is completed." }
        ]
    },
    {
        slug: "astrology-consultation-online",
        title: "Online Vedic Astrology & Kundli Matching Consultation",
        h1: "Online Astrology Consultation & Kundli Matching",
        metaDescription: "Consult experienced Vedic astrologers online for career, marriage, Janam Kundli reading, and Ashtakoot Guna Milan with strict privacy.",
        city: "Online / Pan-India",
        serviceName: "Vedic Astrology & Kundli",
        serviceCategory: "kundli",
        startingPricePaise: 79900,
        duration: "30 - 45 mins",
        intro: "Get thoughtful, traditional Jyotish guidance for career transitions, marriage timing, Kundli matching, and family harmony — over private phone or video consultation with strict confidentiality.",
        highlights: [
            "Verified Jyotish Acharyas across Hindi, English, Telugu, Tamil & Marathi",
            "Personal Janam Patri and 36-Guna Marriage Matching modes",
            "Strict data privacy for birth dates, times, and locations",
            "Clear remedies without fear-based upselling"
        ],
        ctaHref: "/kundli-matching",
        ctaLabel: "Request Consultation",
        faqs: [
            { q: "Is my Kundli and birth information kept private?", a: "Yes. Birth details are confidential and shared only with your assigned astrologer after consent." },
            { q: "What details do I need to share?", a: "Full name, date of birth, accurate birth time, and birth city are sufficient." }
        ]
    },
    {
        slug: "pandit-for-vastu-shanti-in-bengaluru",
        title: "Book Pandit for Vastu Shanti in Bengaluru",
        h1: "Pandit for Vastu Shanti Puja in Bengaluru",
        metaDescription: "Balance home or office energy with verified Vedic Pandits in Bengaluru for Vastu Shanti, Navgraha Puja, and Havan.",
        city: "Bengaluru",
        serviceName: "Vastu Shanti",
        serviceCategory: "pandit",
        startingPricePaise: 450000,
        duration: "2.5 - 3 hours",
        intro: "Bring harmony, positivity, and balanced directional energy to your new apartment, villa, or office in Bengaluru with authentic Vastu Purush Mandal Puja and Havan.",
        highlights: [
            "Serving Indiranagar, Whitefield, HSR, Koramangala, Electronic City & North Bengaluru",
            "Available in Kannada, Hindi, Sanskrit, Telugu, Tamil & English",
            "Optional Vastu Pratima & Havan Samagri kit",
            "Suitable for both homes and commercial offices"
        ],
        ctaHref: "/pandit-booking",
        ctaLabel: "Book Vastu Shanti in Bengaluru",
        faqs: [
            { q: "Can we combine Vastu Shanti with Griha Pravesh?", a: "Yes, our standard Griha Pravesh package already includes Vastu Shanti and Navgraha Havan." },
            { q: "Are Kannada and Tamil Pandits available?", a: "Yes, choose your language preference while submitting the booking form." }
        ]
    },
    {
        slug: "pandit-for-namakaran-in-varanasi",
        title: "Book Pandit for Namakaran Sanskar in Varanasi",
        h1: "Pandit for Namakaran Sanskar in Varanasi",
        metaDescription: "Celebrate your newborn's naming ceremony in Varanasi with learned Kashi Vedic Pandits for auspicious Nakshatra-based Namakaran vidhi.",
        city: "Varanasi",
        serviceName: "Namakaran Sanskar",
        serviceCategory: "pandit",
        startingPricePaise: 250000,
        duration: "1.5 - 2 hours",
        intro: "Honor the sacred arrival of your baby with traditional Kashi-style Namakaran Sanskar, complete with Janma Nakshatra check, auspicious starting syllable guidance, and family blessings.",
        highlights: [
            "Experienced Kashi Karmakand Pandits",
            "Includes Nakshatra-based auspicious naming syllables",
            "Ganesh, Kalash & Matrika Pujan vidhi",
            "Warm, family-friendly ritual pace"
        ],
        ctaHref: "/pandit-booking",
        ctaLabel: "Book Namakaran in Varanasi",
        faqs: [
            { q: "Does the Pandit suggest auspicious starting letters?", a: "Yes, share the baby's birth date, time, and place so the Pandit can verify the Janma Nakshatra syllables." }
        ]
    },
    {
        slug: "pilgrimage-booking-kashi-ayodhya",
        title: "Kashi Ayodhya Prayagraj Pilgrimage Yatra Booking",
        h1: "Kashi – Ayodhya – Prayagraj Pilgrimage Package",
        metaDescription: "Book guided 4-day Kashi Vishwanath, Ayodhya Ram Mandir, and Prayagraj Triveni Sangam yatra with sattvik meals, AC stay, and local transfers.",
        city: "Varanasi & Ayodhya",
        serviceName: "Kashi–Ayodhya Yatra",
        serviceCategory: "pilgrimage",
        startingPricePaise: 1450000,
        duration: "4 days / 3 nights",
        intro: "Embark on a peaceful, well-coordinated pilgrimage covering Shri Kashi Vishwanath Dham, evening Ganga Aarti, Triveni Sangam, and Shri Ram Janmabhoomi Ayodhya with sattvik dining and senior-friendly pacing.",
        highlights: [
            "Clean AC hotels and pure vegetarian sattvik meals",
            "Private AC vehicle transfers between Varanasi, Prayagraj & Ayodhya",
            "Experienced local yatra coordinator for darshan guidance",
            "Transparent inclusions & exclusions upfront"
        ],
        ctaHref: "/pilgrimage",
        ctaLabel: "View Pilgrimage Package",
        faqs: [
            { q: "Is this yatra suitable for senior citizens?", a: "Yes, we keep temple walking schedules relaxed and can help coordinate local e-rickshaws or wheelchairs where available." },
            { q: "Are train or flight tickets included?", a: "Intercity flights/trains to Varanasi are excluded so travelers can pick their preferred departure city." }
        ]
    }
];

export const FAQ_ITEMS: FaqItem[] = [
    {
        category: "Booking",
        q: "How do I book a Pandit or Online Puja?",
        a: "Visit the Pandit Booking or Online Puja page, choose your Puja Type, Temple (for online puja), Date, Time Slot, and Language from the dropdown menus, and submit your request. You can track progress using your booking reference ID."
    },
    {
        category: "Booking",
        q: "How are Pandits, Astrologers, and Service Providers verified?",
        a: "Every service provider completes identity (KYC) verification, mobile check, address verification, experience review, and admin approval before their profile or services go live on the website."
    },
    {
        category: "Samagri",
        q: "Do I need to arrange Puja Samagri myself?",
        a: "It depends on the service. For home Pandits, you can select whether you want a Samagri kit added or receive a clear checklist to arrange items locally. For Online Temple Pujas, all ritual samagri is included."
    },
    {
        category: "Prasad",
        q: "Can I receive Temple Prasad after an Online Puja?",
        a: "Yes, most Online Temple Puja packages offer an optional Prasad delivery add-on across serviceable Indian pincodes. Just tick the Prasad option and enter your complete shipping address while booking."
    },
    {
        category: "Payments",
        q: "Which payment methods are supported?",
        a: "When the payment gateway (Razorpay) is active, UPI, Debit Cards, Credit Cards, and Net Banking are supported. During the pre-gateway launch phase, orders and bookings are logged cleanly as unpaid requests confirmed over WhatsApp."
    },
    {
        category: "Payments",
        q: "Are there any hidden charges or coupon discounts?",
        a: "All pricing is shown transparently in the cart and checkout summary including service charges, applicable delivery fees, and coupon discounts (try SANATAN10 or PUJA101 on eligible orders)."
    },
    {
        category: "Cancellation",
        q: "What is the cancellation and rescheduling policy?",
        a: "Most Pandit and Online Puja bookings can be cancelled or rescheduled free of charge up to 24 hours prior to the scheduled slot. Pilgrimage and large events have specific notice windows displayed on each detail page."
    },
    {
        category: "Tracking",
        q: "How can I track my booking status?",
        a: "Use the Track Booking page with your Booking Reference ID and the last 4 digits of your registered mobile number to check all 7 statuses from Booking Requested through Service Completed."
    },
    {
        category: "Privacy",
        q: "Is my Kundli and personal data safe?",
        a: "Yes. Kundli birth details, phone numbers, and addresses are kept strictly confidential and used solely to fulfill your requested service or consultation. You can also submit an Account Deletion Request from My Account."
    }
];
