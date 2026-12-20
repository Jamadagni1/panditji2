/** Describes every table the admin panel can add, edit, reorder and delete. Plain data: safe to import anywhere. */
export type Field = {
    name: string;
    label: string;
    type: "text" | "textarea" | "number" | "bool" | "select" | "list" | "json";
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
};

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
        key: "deletion-requests",
        label: "Deletion Requests",
        table: "account_deletion_requests",
        order: "created_at.desc",
        search: ["email", "phone", "reason", "status"],
        summary: ["email", "phone", "status", "reason"],
        noCreate: true,
        hint: "Customer account deletion requests submitted from /account (PRD Section 11).",
        fields: [
            { name: "status", label: "Status", type: "select", required: true, options: ["pending", "completed", "rejected"] },
            { name: "email", label: "Email", type: "text", max: 200 },
            { name: "phone", label: "Phone", type: "text", max: 20 },
            { name: "reason", label: "Reason", type: "textarea", max: 2000 }
        ]
    },
    {
        key: "audit-logs",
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
    }
];

export const resourceByKey = (key: string) => RESOURCES.find((r) => r.key === key);
