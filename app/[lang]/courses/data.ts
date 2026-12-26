import { selectRows } from "@/lib/supabase";

export type Course = {
    id: string;
    slug: string;
    name: string;
    subject: string;
    mode: "online" | "offline" | "both";
    descr: string;
    duration: string;
    schedule: string;
    teacher: string;
    city: string;
    pricePaise: number;
    imageUrl: string | null;
};

type CourseRow = Omit<Course, "pricePaise" | "imageUrl"> & { price_paise: number; image_url: string | null };

/** Active courses from the courses table. Empty list when the table is unreachable or has no rows. */
export async function loadCourses(): Promise<Course[]> {
    try {
        const rows = await selectRows<CourseRow>(
            "courses",
            "select=id,slug,name,subject,mode,descr,duration,schedule,teacher,city,price_paise,image_url&active=eq.true&order=sort_order.asc,created_at.asc&limit=100",
            60
        );
        return rows.map((r) => ({
            id: r.id,
            slug: r.slug,
            name: r.name,
            subject: r.subject,
            mode: r.mode,
            descr: r.descr,
            duration: r.duration,
            schedule: r.schedule,
            teacher: r.teacher,
            city: r.city,
            pricePaise: r.price_paise,
            imageUrl: r.image_url?.startsWith("https://") ? r.image_url : null
        }));
    } catch (error) {
        console.error("courses load failed", error);
        return [];
    }
}
