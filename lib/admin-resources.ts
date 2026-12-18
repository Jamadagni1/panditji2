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
