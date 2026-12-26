import "./courses.css";

export default function CoursesLoading() {
    return (
        <main className="mp-page courses-page">
            <div className="mp-container">
                <div className="courses-skeleton" aria-busy="true" role="status">
                    <div className="courses-skeleton-card" />
                    <div className="courses-skeleton-card" />
                    <div className="courses-skeleton-card" />
                </div>
            </div>
        </main>
    );
}
