import HomePage from "@/components/home/HomePage";
import { loadHomeLive } from "@/components/home/live-data";
import { getHomeContent } from "@/lib/content";

export default async function Page() {
    const [content, live] = await Promise.all([getHomeContent(), loadHomeLive()]);
    return <HomePage content={content} live={live} />;
}
