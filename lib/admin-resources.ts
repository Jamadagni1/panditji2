/** Admin areas; ROLE_AREAS in lib/admin-auth.ts decides which role may open each one. */
export type AdminArea = "dashboard" | "customers" | "bookings" | "catalogue" | "vendors" | "content" | "payments" | "activity" | "admins";

/** Describes every table the admin panel can add, edit, reorder and delete. Plain data: safe to import anywhere. */
export type Field = {
    name: string;
    label: string;
    type: "text" | "textarea" | "number" | "bool" | "select" | "list" | "json" | "date";
    required?: boolean;
    options?: string[];
    max?: number;
    help?: string;
    /** Value pre-filled on the "add" form. */
    initial?: string;
};

export type Resource = {
    key: string;
    label: string;
    table: string;
    /** Primary key column; defaults to "id". */
    pk?: string;
    fields: Field[];
    /** Field names shown in the row summary. The first is the title. */
    summary: string[];
    /** Table has a sort_order column, so rows can be moved up and down. */
    sortable?: boolean;
    /** Text columns the search box matches. */
    search: string[];
    order: string;
    /** No "add" form (rows come from visitors). */
    noCreate?: boolean;
    seed?: boolean;
    hint?: string;
    /** Who may open this table in the admin. Defaults to "catalogue". */
    area?: AdminArea;
    /** Money and audit records: rows can be viewed and (where offered) status-changed, never deleted. Defaults to true. */
    deletable?: boolean;
};

export const resourceArea = (r: Resource): AdminArea => r.area ?? "catalogue";
export const resourceDeletable = (r: Resource): boolean => r.deletable !== false;

const active: Field = { name: "active", label: "Visible on site", type: "bool", initial: "1" };

export const RESOURCES: Resource[] = [
    {
        key: "astrologers",
        label: "Astrologers",
        table: "astrologers",
        sortable: true,
        seed: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "role"],
        summary: ["name", "role", "fee"],
        fields: [
            { name: "slug", label: "Short id (unique, no spaces)", type: "text", required: true, max: 60 },
            { name: "name", label: "Name", type: "text", required: true, max: 150 },
            { name: "cat", label: "Category", type: "select", required: true, options: ["vedic", "marriage", "numerology"] },
            { name: "role", label: "Role", type: "text", required: true, max: 200 },
            { name: "exp", label: "Experience / description", type: "textarea", max: 500 },
            { name: "fee", label: "Fee", type: "text", max: 60, initial: "₹1,100 / 30 Min" },
            { name: "avatar", label: "Icon class (Font Awesome)", type: "text", max: 60, initial: "fas fa-eye" },
            active
        ]
    },
    {
        key: "books",
        label: "Shastra books",
        table: "shastra_books",
        sortable: true,
        seed: true,
        order: "sort_order.asc,created_at.asc",
        search: ["title", "descr"],
        summary: ["title", "cat_label"],
        fields: [
            { name: "slug", label: "Short id (unique, no spaces)", type: "text", required: true, max: 60 },
            { name: "title", label: "Title", type: "text", required: true, max: 200 },
            { name: "cat", label: "Category", type: "select", required: true, options: ["vedas", "upanishads", "itihasa_gita", "puranas", "darshana", "sahitya"] },
            { name: "cat_label", label: "Category label shown", type: "text", required: true, max: 100 },
            { name: "icon", label: "Icon class (Font Awesome)", type: "text", max: 100, initial: "fas fa-book" },
            { name: "descr", label: "Description", type: "textarea", max: 2000 },
            { name: "structure", label: "Structure", type: "textarea", max: 2000 },
            { name: "sample", label: "Sample verse", type: "textarea", max: 2000 },
            active
        ]
    },
    {
        key: "pandits",
        label: "Pandits",
        table: "pandits",
        sortable: true,
        seed: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "city"],
        summary: ["name", "rating", "bio"],
        fields: [
            { name: "name", label: "Name", type: "text", required: true, max: 100 },
            { name: "rating", label: "Rating shown on home", type: "text", max: 40, help: "e.g. 4.9 (250+); empty hides the stars" },
            { name: "avatar", label: "Icon class (Font Awesome)", type: "text", max: 60, initial: "fas fa-om" },
            { name: "city", label: "City", type: "text", max: 100 },
            { name: "languages", label: "Languages", type: "list", help: "Comma separated" },
            { name: "specialties", label: "Specialties", type: "list", help: "Comma separated" },
            { name: "experience_years", label: "Years of experience", type: "number" },
            { name: "photo_url", label: "Photo URL", type: "text", help: "Upload under Media, paste the URL" },
            { name: "bio", label: "Short description (shown on home)", type: "textarea", max: 2000 },
            active
        ]
    },
    {
        key: "temples",
        label: "Temples",
        table: "temples",
        sortable: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "city", "deity"],
        summary: ["name", "city", "deity"],
        fields: [
            { name: "slug", label: "Short id (unique, no spaces)", type: "text", required: true, max: 60 },
            { name: "name", label: "Name", type: "text", required: true, max: 150 },
            { name: "city", label: "City", type: "text", required: true, max: 100 },
            { name: "state", label: "State", type: "text", max: 100 },
            { name: "deity", label: "Deity", type: "text", max: 120 },
            { name: "descr", label: "Description", type: "textarea", max: 2000 },
            { name: "photo_url", label: "Photo URL", type: "text", help: "Upload under Media, paste the URL" },
            { name: "icon", label: "Icon class (Font Awesome)", type: "text", max: 60, initial: "fas fa-gopuram" },
            active
        ]
    },
    {
        key: "online-puja-packages",
        label: "Online Puja Packages",
        table: "online_puja_packages",
        sortable: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "temple_slug", "tag"],
        summary: ["name", "temple_slug", "duration"],
        fields: [
            { name: "slug", label: "Short id (unique, no spaces)", type: "text", required: true, max: 60 },
            { name: "temple_id", label: "Temple UUID (optional)", type: "text", max: 36, help: "Optional FK from Temples table (leave blank if using temple_slug only)" },
            { name: "temple_slug", label: "Temple slug", type: "text", max: 60, help: "Matches a Temple's short id (slug)" },
            { name: "name", label: "Package name", type: "text", required: true, max: 200 },
            { name: "tag", label: "Tag", type: "text", max: 100 },
            { name: "descr", label: "Description", type: "textarea", max: 2000 },
            { name: "duration", label: "Duration", type: "text", max: 80, help: "e.g. 45 mins" },
            { name: "price_paise", label: "Price (paise)", type: "number", required: true, initial: "0", help: "e.g. 110000 = ₹1,100" },
            { name: "includes", label: "Includes", type: "list", help: "Comma separated" },
            { name: "excludes", label: "Excludes", type: "list", help: "Comma separated" },
            { name: "prasad_available", label: "Prasad available", type: "bool", initial: "1" },
            { name: "prasad_fee_paise", label: "Prasad fee (paise)", type: "number", initial: "0", help: "e.g. 25100 = ₹251" },
            { name: "cancellation_policy", label: "Cancellation policy", type: "textarea", max: 1000 },
            active
        ]
    },
    {
        key: "services",
        label: "Services Catalog",
        table: "service_catalog",
        sortable: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "category", "tag", "provider_name"],
        summary: ["name", "category", "duration"],
        hint: "Unified marketplace services shown on /services and /services/[slug].",
        fields: [
            { name: "slug", label: "Short id (unique, no spaces)", type: "text", required: true, max: 80 },
            { name: "category", label: "Category", type: "text", required: true, max: 60, help: "e.g. pandit, online_puja, astrology, samagri, events, pilgrimage, courses, yoga" },
            { name: "name", label: "Service name", type: "text", required: true, max: 200 },
            { name: "tag", label: "Tag", type: "text", max: 100 },
            { name: "descr", label: "Description", type: "textarea", max: 2000 },
            { name: "duration", label: "Duration", type: "text", max: 80, help: "e.g. 2 hours" },
            { name: "price_paise", label: "Starting price (paise)", type: "number", required: true, initial: "0", help: "e.g. 210000 = ₹2,100" },
            { name: "cities", label: "Cities", type: "list", help: "Comma separated" },
            { name: "languages", label: "Languages", type: "list", help: "Comma separated" },
            { name: "service_type", label: "Service type", type: "select", required: true, options: ["online", "offline", "both"] },
            { name: "includes", label: "Includes", type: "list", help: "Comma separated" },
            { name: "excludes", label: "Excludes", type: "list", help: "Comma separated" },
            { name: "samagri_provider", label: "Samagri responsibility", type: "text", max: 200 },
            { name: "photo_url", label: "Photo URL", type: "text", max: 500, help: "Upload under Media, paste the URL" },
            { name: "time_slots", label: "Time slots", type: "list", help: "Comma separated, e.g. 06:00-08:00, 18:00-20:00" },
            { name: "provider_name", label: "Provider name", type: "text", max: 150 },
            { name: "rating", label: "Rating (whole number 1-5)", type: "number", help: "Optional whole number; decimals can be edited in SQL" },
            { name: "cancellation_policy", label: "Cancellation policy", type: "textarea", max: 1000 },
            active
        ]
    },
    {
        key: "events",
        label: "Events & Katha",
        table: "events",
        sortable: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "event_type", "city", "organizer"],
        summary: ["name", "event_type", "city"],
        hint: "Religious katha, bhajan, satsang, and mahotsav listings shown on /events.",
        fields: [
            { name: "slug", label: "Short id (unique, no spaces)", type: "text", required: true, max: 80 },
            { name: "name", label: "Event name", type: "text", required: true, max: 200 },
            { name: "event_type", label: "Event type", type: "text", required: true, max: 80, help: "e.g. Ramkatha, Bhagwat Katha, Sundarkand" },
            { name: "city", label: "City", type: "text", max: 100 },
            { name: "venue", label: "Venue", type: "text", max: 200 },
            { name: "event_date", label: "Event date (YYYY-MM-DD)", type: "text", required: true, max: 10, help: "Format: 2026-12-25" },
            { name: "duration", label: "Duration", type: "text", max: 80 },
            { name: "price_paise", label: "Starting price (paise)", type: "number", required: true, initial: "0", help: "e.g. 510000 = ₹5,100" },
            { name: "organizer", label: "Organizer", type: "text", max: 150 },
            { name: "descr", label: "Description", type: "textarea", max: 2000 },
            active
        ]
    },
    {
        key: "pilgrimage-packages",
        label: "Pilgrimage Packages",
        table: "pilgrimage_packages",
        sortable: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "temple_city", "state"],
        summary: ["name", "temple_city", "duration_days"],
        hint: "Yatra and darshan packages shown on /pilgrimage.",
        fields: [
            { name: "slug", label: "Short id (unique, no spaces)", type: "text", required: true, max: 80 },
            { name: "name", label: "Package name", type: "text", required: true, max: 200 },
            { name: "temple_city", label: "Temple city", type: "text", required: true, max: 100 },
            { name: "state", label: "State", type: "text", max: 100 },
            { name: "duration_days", label: "Duration (days)", type: "number", required: true, initial: "3" },
            { name: "price_paise", label: "Price (paise)", type: "number", required: true, initial: "0", help: "e.g. 1499900 = ₹14,999" },
            { name: "includes", label: "Includes", type: "list", help: "Comma separated" },
            { name: "excludes", label: "Excludes", type: "list", help: "Comma separated" },
            { name: "descr", label: "Description", type: "textarea", max: 2000 },
            active
        ]
    },
    {
        key: "coupons",
        area: "content",
        label: "Coupons",
        table: "coupons",
        order: "created_at.desc",
        search: ["code", "discount_type"],
        summary: ["code", "discount_type", "discount_value"],
        hint: "Discount codes validated server-side during cart/checkout. Set expires_at directly in SQL if needed.",
        fields: [
            { name: "code", label: "Coupon code", type: "text", required: true, max: 40 },
            { name: "discount_type", label: "Discount type", type: "select", required: true, options: ["percent", "flat"] },
            { name: "discount_value", label: "Discount value (% or paise)", type: "number", required: true, initial: "10" },
            { name: "min_order_paise", label: "Min order (paise)", type: "number", initial: "0" },
            { name: "max_discount_paise", label: "Max discount cap (paise)", type: "number", help: "Optional cap for percent coupons" },
            active
        ]
    },
    {
        key: "commission-rules",
        area: "payments",
        deletable: false,
        label: "Commission Rules",
        table: "commission_rules",
        order: "category.asc",
        search: ["category"],
        summary: ["category", "percent"],
        hint: "Per-category platform commission percentages used on Payments & CSV settlements.",
        fields: [
            { name: "category", label: "Category key", type: "text", required: true, max: 60, help: "e.g. pandit, online_puja, astrology, samagri, events, pilgrimage, courses, yoga" },
            { name: "percent", label: "Commission % (0-100)", type: "number", required: true, initial: "15", help: "Whole percent 0-100 (decimals editable in SQL)" }
        ]
    },
    {
        key: "orders",
        area: "bookings",
        deletable: false,
        label: "Orders",
        table: "orders",
        order: "created_at.desc",
        search: ["full_name", "phone", "city", "coupon_code"],
        summary: ["full_name", "total_paise", "status", "payment_status"],
        noCreate: true,
        hint: "Customer checkout orders from /checkout (totals computed server-side).",
        fields: [
            { name: "status", label: "Order status", type: "select", required: true, options: ["requested", "confirmed", "processing", "shipped", "delivered", "cancelled"] },
            { name: "payment_status", label: "Payment status", type: "select", required: true, options: ["unpaid", "paid", "refunded"] },
            { name: "city", label: "City", type: "text", max: 100 },
            { name: "pincode", label: "Pincode", type: "text", max: 12 },
            { name: "address", label: "Shipping address", type: "textarea", max: 500 },
            { name: "coupon_code", label: "Coupon code", type: "text", max: 40 },
            { name: "items", label: "Order items (JSON)", type: "json", required: true }
        ]
    },
    {
        key: "audit-logs",
        area: "activity",
        deletable: false,
        label: "Audit Logs",
        table: "audit_logs",
        order: "created_at.desc",
        search: ["actor", "action", "target_type", "target_id"],
        summary: ["action", "actor", "target_type", "target_id"],
        noCreate: true,
        hint: "Operational log of vendor registrations, approvals, booking transitions, and admin actions.",
        fields: [
            { name: "actor", label: "Actor", type: "text", max: 200 },
            { name: "action", label: "Action", type: "text", max: 100 },
            { name: "target_type", label: "Target type", type: "text", max: 100 },
            { name: "target_id", label: "Target ID", type: "text", max: 100 },
            { name: "meta", label: "Metadata (JSON)", type: "json" }
        ]
    },
    {
        key: "puja-cards",
        area: "content",
        label: "Home: Puja cards",
        table: "home_puja_cards",
        sortable: true,
        seed: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "descr", "tag"],
        summary: ["name", "tag"],
        hint: "The cards in \"पूजा-पाठ, अनुष्ठान एवं पर्व\" on the home page. They also fill the booking form's pooja list.",
        fields: [
            { name: "name", label: "Name", type: "text", required: true, max: 200 },
            { name: "tag", label: "Small tag above the name", type: "text", max: 100 },
            { name: "descr", label: "Description", type: "textarea", max: 500 },
            active
        ]
    },
    {
        key: "sanskaars",
        area: "content",
        label: "Home: 16 Sanskaars",
        table: "home_sanskaars",
        sortable: true,
        seed: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "descr"],
        summary: ["name", "descr"],
        hint: "The sanskaar cards on the home page. They also fill the booking form's sanskaar list.",
        fields: [
            { name: "name", label: "Name", type: "text", required: true, max: 200 },
            { name: "descr", label: "Description", type: "textarea", max: 500 },
            active
        ]
    },
    {
        key: "reviews",
        area: "vendors",
        label: "Reviews",
        table: "reviews",
        order: "created_at.desc",
        search: ["name", "body", "city"],
        summary: ["name", "rating", "body"],
        fields: [
            { name: "name", label: "Name", type: "text", required: true, max: 100 },
            { name: "city", label: "City", type: "text", max: 100 },
            { name: "rating", label: "Rating (1-5)", type: "number", required: true, initial: "5" },
            { name: "body", label: "Review", type: "textarea", required: true, max: 1000 },
            { name: "lang", label: "Language code", type: "text", required: true, max: 2, initial: "hi" },
            { name: "approved", label: "Approved (visible)", type: "bool" }
        ]
    },
    {
        key: "enquiries",
        area: "customers",
        label: "Enquiries",
        table: "enquiries",
        order: "created_at.desc",
        search: ["full_name", "phone", "email", "message"],
        summary: ["full_name", "topic", "phone", "message"],
        noCreate: true,
        fields: [
            { name: "status", label: "Status", type: "select", required: true, options: ["new", "replied", "closed"] },
            { name: "notes", label: "Internal notes", type: "textarea", max: 2000 }
        ]
    },
    {
        key: "settings",
        area: "content",
        label: "Site settings",
        table: "site_settings",
        pk: "key",
        order: "key.asc",
        search: ["key"],
        summary: ["key", "value"],
        hint: "Public key/value store (banner text, contact numbers, flags). Never put secrets here.",
        fields: [
            { name: "key", label: "Key", type: "text", required: true, max: 100 },
            { name: "value", label: "Value (JSON, e.g. \"text\", 123, true, {\"a\":1})", type: "json", required: true }
        ]
    },
    {
        key: "categories",
        label: "Categories",
        table: "categories",
        sortable: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "slug"],
        summary: ["name", "slug"],
        hint: "Top-level categories. Add a new category here and it appears in the category lists.",
        fields: [
            { name: "slug", label: "Short id (unique, no spaces)", type: "text", required: true, max: 60 },
            { name: "name", label: "Name", type: "text", required: true, max: 100 },
            { name: "descr", label: "Description", type: "textarea", max: 500 },
            { name: "image_url", label: "Image URL", type: "text", max: 500, help: "Upload under Media, paste the URL" },
            active
        ]
    },
    {
        key: "courses",
        label: "Courses",
        table: "courses",
        sortable: true,
        order: "sort_order.asc,created_at.asc",
        search: ["name", "subject", "teacher", "city"],
        summary: ["name", "subject", "mode"],
        fields: [
            { name: "slug", label: "Short id (unique, no spaces)", type: "text", required: true, max: 120 },
            { name: "name", label: "Course name", type: "text", required: true, max: 200 },
            { name: "subject", label: "Subject", type: "text", max: 80 },
            { name: "mode", label: "Mode", type: "select", required: true, options: ["online", "offline", "both"], initial: "online" },
            { name: "descr", label: "Description", type: "textarea", max: 3000 },
            { name: "duration", label: "Duration", type: "text", max: 100, help: "e.g. 3 months" },
            { name: "schedule", label: "Schedule", type: "text", max: 200, help: "e.g. Mon-Fri, 7-8 AM" },
            { name: "teacher", label: "Teacher", type: "text", max: 150 },
            { name: "city", label: "City", type: "text", max: 100 },
            { name: "price_paise", label: "Price (paise)", type: "number", required: true, initial: "0", help: "e.g. 500000 = ₹5,000" },
            { name: "image_url", label: "Image URL", type: "text", max: 500, help: "Upload under Media, paste the URL" },
            active
        ]
    },
    {
        key: "banners",
        label: "Banners & Festivals",
        table: "banners",
        area: "content",
        sortable: true,
        order: "sort_order.asc,created_at.asc",
        search: ["title", "subtitle"],
        summary: ["title", "kind", "ends_at"],
        hint: "Home banners, festival offers and site-wide announcements. Leave the dates empty to show always.",
        fields: [
            { name: "kind", label: "Type", type: "select", required: true, options: ["banner", "festival", "announcement"], initial: "banner" },
            { name: "title", label: "Title", type: "text", required: true, max: 200 },
            { name: "subtitle", label: "Subtitle", type: "text", max: 300 },
            { name: "image_url", label: "Image URL", type: "text", max: 500, help: "Upload under Media, paste the URL" },
            { name: "link", label: "Link", type: "text", max: 300, help: "e.g. /services or https://..." },
            { name: "starts_at", label: "Starts on", type: "date" },
            { name: "ends_at", label: "Ends on", type: "date" },
            active
        ]
    },
    {
        key: "referral-codes",
        label: "Referral Codes",
        table: "referral_codes",
        area: "content",
        order: "created_at.desc",
        search: ["code", "owner_name"],
        summary: ["code", "owner_name", "uses"],
        hint: "Uses are counted by the checkout and cannot be edited here.",
        fields: [
            { name: "code", label: "Code", type: "text", required: true, max: 40 },
            { name: "owner_name", label: "Owner name", type: "text", max: 150 },
            { name: "reward_paise", label: "Reward (paise)", type: "number", required: true, initial: "0" },
            active
        ]
    },
    {
        key: "festivals",
        label: "Festival Calendar",
        table: "festivals",
        area: "content",
        order: "festival_date.asc",
        search: ["name_en", "name_hi", "puja_slug"],
        summary: ["name_en", "festival_date", "verified"],
        hint: "Festival dates must be verified by the pandit before you tick Verified. Only verified festivals show on /festivals.",
        fields: [
            { name: "name_en", label: "Name (English)", type: "text", required: true, max: 120 },
            { name: "name_hi", label: "Name (Hindi)", type: "text", required: true, max: 120 },
            { name: "festival_date", label: "Festival date", type: "date", required: true },
            { name: "puja_slug", label: "Related puja (service short id)", type: "text", max: 80, help: "Matches a Services Catalog short id, e.g. satyanarayan-katha" },
            { name: "verified", label: "Verified date", type: "bool", initial: "0" }
        ]
    },
    {
        key: "gallery",
        label: "Gallery Photos",
        table: "gallery_items",
        area: "content",
        order: "created_at.desc",
        search: ["title", "event_name"],
        summary: ["title", "event_name", "published"],
        hint: "Photos show on /gallery only when Published and Family permission are both ticked.",
        fields: [
            { name: "title", label: "Title", type: "text", required: true, max: 200 },
            { name: "image_path", label: "Image URL", type: "text", required: true, max: 500, help: "Upload under Media, paste the URL" },
            { name: "event_name", label: "Event name", type: "text", max: 200 },
            { name: "event_date", label: "Event date", type: "date" },
            { name: "permission_confirmed", label: "Family permission confirmed", type: "bool", initial: "0" },
            { name: "published", label: "Published on site", type: "bool", initial: "0" }
        ]
    },
    {
        key: "daily-horoscopes",
        label: "Daily Horoscope",
        table: "daily_horoscopes",
        area: "content",
        order: "day.desc",
        search: ["sign", "summary"],
        summary: ["day", "sign", "lang", "reviewed"],
        hint: "One text per sign, date and language. Shown only on its own day and only when Reviewed is ticked.",
        fields: [
            { name: "day", label: "Day", type: "date", required: true },
            { name: "sign", label: "Sign", type: "select", required: true, options: ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] },
            { name: "lang", label: "Language", type: "select", required: true, options: ["hi", "en"], initial: "hi" },
            { name: "summary", label: "Today's reading", type: "textarea", required: true, max: 2000 },
            { name: "reviewed", label: "Reviewed by astrologer", type: "bool", initial: "0" }
        ]
    },
    {
        key: "panchang-overrides",
        label: "Panchang Overrides",
        table: "panchang_overrides",
        pk: "day",
        area: "content",
        order: "day.desc",
        search: [],
        summary: ["day", "data"],
        hint: "Verified panchang values for one day. Keys: tithi, paksha, nakshatra, yoga, karana, moonSign, sunrise, sunset, moonrise, moonset, abhijit, amrit, rahu, yam, gulik. Empty values keep the calculated ones.",
        fields: [
            { name: "day", label: "Day", type: "date", required: true },
            { name: "data", label: "Values (JSON object)", type: "json", required: true, initial: "{}" }
        ]
    },
    {
        key: "seo-meta",
        label: "SEO Metadata",
        table: "seo_meta",
        pk: "path",
        area: "content",
        order: "path.asc",
        search: ["path", "title"],
        summary: ["path", "title"],
        hint: "Page title and description per path, without the language prefix, e.g. /services.",
        fields: [
            { name: "path", label: "Path", type: "text", required: true, max: 200, help: "e.g. /services or /categories/pandit" },
            { name: "title", label: "Title", type: "text", max: 200 },
            { name: "descr", label: "Description", type: "textarea", max: 400 }
        ]
    }
];

export const resourceByKey = (key: string) => RESOURCES.find((r) => r.key === key);
