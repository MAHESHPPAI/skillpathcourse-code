import * as React from "react"
import { addPropertyControls, ControlType } from "framer"

const COURSES_URL =
    "https://syncsphere-hiv6.onrender.com/assignment/course-data"
const COUNTRY_URL =
    "https://syncsphere-hiv6.onrender.com/assignment/country-code"

type Course = {
    courseName: string
    courseCode: string
    description: string
    mainCategory: string
    shortCourse: string
    courseType: string
    pricePaise: number
    priceUsdCents: number
    mangoId: string
    refundable: boolean
}

type Props = {
    accentColor: string
    cardRadius: number
}

type RequestStatus = "loading" | "success" | "error"

function formatPrice(course: Course, countryCode: string | null) {
    // The API returns paise and cents, so both values must be divided by 100.
    // USD is the visible fallback if country detection fails.
    if (countryCode === "IN") {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(course.pricePaise / 100)
    }

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
    }).format(course.priceUsdCents / 100)
}

function SkeletonCard({ radius }: { radius: number }) {
    return (
        <div
            className="skeleton-card"
            style={{ borderRadius: radius }}
            aria-hidden="true"
        >
            <div className="skeleton skeleton-meta" />
            <div className="skeleton skeleton-title" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line skeleton-short" />
            <div className="skeleton skeleton-price" />
        </div>
    )
}

function ErrorState({
    onRetry,
    radius,
}: {
    onRetry: () => void
    radius: number
}) {
    return (
        <div
            className="state-panel error-panel"
            style={{ borderRadius: radius }}
            role="alert"
        >
            <div className="state-icon">!</div>
            <div>
                <h3>The course list took a wrong turn.</h3>
                <p>We couldn't load the latest learning paths.</p>
                <button className="action-link" onClick={onRetry}>
                    Try again
                </button>
            </div>
        </div>
    )
}

export default function SkillpathCourses({ accentColor, cardRadius }: Props) {
    const [courses, setCourses] = React.useState<Course[]>([])
    const [coursesStatus, setCoursesStatus] =
        React.useState<RequestStatus>("loading")
    const [countryCode, setCountryCode] = React.useState<string | null>(null)
    const [countryStatus, setCountryStatus] =
        React.useState<RequestStatus>("loading")
    const [search, setSearch] = React.useState("")
    const [sort, setSort] = React.useState("featured")
    const [retryNumber, setRetryNumber] = React.useState(0)

    const loadCourses = React.useCallback(async (signal?: AbortSignal) => {
        setCoursesStatus("loading")

        try {
            const response = await fetch(COURSES_URL, {
                method: "GET",
                signal,
            })

            if (!response.ok) {
                throw new Error(`Course request failed: ${response.status}`)
            }

            const data = await response.json()
            setCourses(Array.isArray(data) ? data : [])
            setCoursesStatus("success")
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                return
            }

            setCourses([])
            setCoursesStatus("error")
        }
    }, [])

    const loadCountry = React.useCallback(async (signal?: AbortSignal) => {
        setCountryStatus("loading")

        try {
            const response = await fetch(COUNTRY_URL, {
                method: "GET",
                signal,
            })

            if (!response.ok) {
                throw new Error(`Country request failed: ${response.status}`)
            }

            const data = await response.json()
            const code = data?.country_code === "IN" ? "IN" : "US"

            setCountryCode(code)
            setCountryStatus("success")
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                return
            }

            setCountryCode(null)
            setCountryStatus("error")
        }
    }, [])

    React.useEffect(() => {
        const controller = new AbortController()

        loadCourses(controller.signal)
        loadCountry(controller.signal)

        return () => controller.abort()
    }, [loadCourses, loadCountry, retryNumber])

    const visibleCourses = React.useMemo(() => {
        const searchText = search.trim().toLowerCase()

        const filtered = courses.filter((course) => {
            if (!searchText) return true

            return [
                course.courseName,
                course.description,
                course.mainCategory,
                course.shortCourse,
                course.courseType,
            ]
                .join(" ")
                .toLowerCase()
                .includes(searchText)
        })

        if (sort === "price-low") {
            return [...filtered].sort(
                (a, b) => a.priceUsdCents - b.priceUsdCents
            )
        }

        if (sort === "price-high") {
            return [...filtered].sort(
                (a, b) => b.priceUsdCents - a.priceUsdCents
            )
        }

        return filtered
    }, [courses, search, sort])

    const retryEverything = () => setRetryNumber((value) => value + 1)
    const retryCountryOnly = () => loadCountry()

    return (
        <section
            className="courses-section"
            aria-labelledby="skillpath-courses-heading"
            style={
                {
                    "--accent": accentColor,
                } as React.CSSProperties
            }
        >
            <style>{`
                .courses-section {
                    width: 100%;
                    min-width: 0;
                    box-sizing: border-box;
                    color: #171A1C;
                    font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
                }

                .desktop-heading {
                    display: inline;
                }

                .mobile-heading {
                    display: none;
                }

                .section-heading-row {
                    display: flex;
                    align-items: flex-end;
                    justify-content: space-between;
                    gap: 24px;
                    margin-bottom: 28px;
                }

                .section-heading-row h2 {
                    max-width: 680px;
                    margin: 0 0 10px;
                    font-family: "DM Serif Display", Georgia, serif;
                    font-size: 40px;
                    font-weight: 400;
                    line-height: 1.08;
                    letter-spacing: -0.025em;
                }

                .section-heading-row p {
                    max-width: 580px;
                    margin: 0;
                    color: #465054;
                    font-size: 16px;
                    line-height: 1.5;
                }

                .result-count {
                    flex: 0 0 auto;
                    color: #465054;
                    font-size: 14px;
                    white-space: nowrap;
                }

                .controls {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 24px;
                }

                .search-input,
                .sort-select {
                    min-height: 46px;
                    box-sizing: border-box;
                    border: 1px solid #E6E1D7;
                    border-radius: 12px;
                    background: #FFFFFF;
                    color: #171A1C;
                    font: inherit;
                }

                .search-input {
                    flex: 1 1 auto;
                    min-width: 0;
                    padding: 0 16px;
                }

                .sort-select {
                    flex: 0 0 auto;
                    padding: 0 14px;
                }

                .search-input:focus,
                .sort-select:focus,
                .action-link:focus,
                .card-link:focus {
                    outline: 2px solid var(--accent);
                    outline-offset: 3px;
                }

                /* Explicit column counts per the spec: 3 desktop / 2 tablet / 1 mobile.
                   Grid still handles a variable, non-round card count fine since
                   each row just fills what's left with empty grid cells. */
                .course-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 20px;
                    min-width: 0;
                }

                @media (max-width: 1024px) {
                    .course-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                @media (max-width: 699px) {
                    .course-grid {
                        grid-template-columns: 1fr;
                    }
                }

                .course-card,
                .skeleton-card,
                .state-panel {
                    box-sizing: border-box;
                    border: 1px solid #E6E1D7;
                    background: #FFFFFF;
                }

                .course-card {
                    display: flex;
                    min-width: 0;
                    min-height: 292px;
                    flex-direction: column;
                    padding: 24px;
                    border-radius: var(--radius);
                    transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
                }

                .course-card:hover {
                    transform: translateY(-2px);
                    border-color: #C9C0B2;
                    box-shadow: 0 14px 32px rgba(23, 26, 28, 0.08);
                }

                .card-meta {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 8px;
                    min-height: 24px;
                    color: #465054;
                    font-size: 12px;
                    font-weight: 700;
                    letter-spacing: 0.04em;
                    text-transform: uppercase;
                }

                .category {
                    color: var(--accent);
                }

                .type-label {
                    color: #798184;
                }

                .refund-badge {
                    padding: 5px 8px;
                    border-radius: 999px;
                    background: #FCE3DC;
                    color: #8D3426;
                    font-size: 11px;
                    letter-spacing: 0;
                    text-transform: none;
                }

                .course-card h3 {
                    margin: 18px 0 10px;
                    font-family: "DM Serif Display", Georgia, serif;
                    font-size: 24px;
                    font-weight: 400;
                    line-height: 1.12;
                    letter-spacing: -0.015em;
                }

                .description {
                    display: -webkit-box;
                    overflow: hidden;
                    margin: 0;
                    color: #465054;
                    font-size: 15px;
                    line-height: 1.5;
                    -webkit-box-orient: vertical;
                    -webkit-line-clamp: 2;
                }

                .card-bottom {
                    display: flex;
                    align-items: flex-end;
                    justify-content: space-between;
                    gap: 12px;
                    margin-top: auto;
                    padding-top: 24px;
                }

                .price {
                    color: #171A1C;
                    font-size: 20px;
                    font-variant-numeric: tabular-nums;
                    font-weight: 750;
                    white-space: nowrap;
                }

                .card-link,
                .action-link {
                    color: var(--accent);
                    font-size: 14px;
                    font-weight: 750;
                    text-decoration: none;
                    cursor: pointer;
                }

                .state-panel {
                    display: flex;
                    align-items: flex-start;
                    gap: 16px;
                    padding: 28px;
                    border-radius: var(--radius);
                }

                .error-panel {
                    border-color: #E9C3B8;
                    background: #FFF7F3;
                }

                .state-icon {
                    display: grid;
                    width: 32px;
                    height: 32px;
                    flex: 0 0 32px;
                    place-items: center;
                    border-radius: 50%;
                    background: #FCE3DC;
                    color: #8D3426;
                    font-weight: 800;
                }

                .state-panel h3 {
                    margin: 0 0 6px;
                    font-size: 18px;
                    line-height: 1.25;
                }

                .state-panel p {
                    margin: 0 0 14px;
                    color: #465054;
                    font-size: 15px;
                    line-height: 1.5;
                }

                .action-link {
                    border: 0;
                    padding: 0;
                    background: transparent;
                    font-family: inherit;
                }

                .empty-panel {
                    min-height: 180px;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                }

                .empty-panel h3 {
                    margin-bottom: 8px;
                }

                .country-warning {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 16px;
                    margin-bottom: 20px;
                    padding: 14px 16px;
                    border: 1px solid #E6E1D7;
                    border-radius: 12px;
                    background: #FFFFFF;
                    color: #465054;
                    font-size: 14px;
                    line-height: 1.4;
                }

                .country-warning p {
                    margin: 0;
                }

                .skeleton-card {
                    min-height: 292px;
                    padding: 24px;
                    border-radius: var(--radius);
                }

                .skeleton {
                    border-radius: 8px;
                    background: linear-gradient(90deg, #F0EDE6 25%, #F8F6F1 50%, #F0EDE6 75%);
                    background-size: 200% 100%;
                    animation: shimmer 1.35s linear infinite;
                }

                .skeleton-meta {
                    width: 38%;
                    height: 14px;
                }

                .skeleton-title {
                    width: 76%;
                    height: 26px;
                    margin-top: 28px;
                }

                .skeleton-line {
                    width: 100%;
                    height: 14px;
                    margin-top: 14px;
                }

                .skeleton-short {
                    width: 62%;
                }

                .skeleton-price {
                    width: 46%;
                    height: 22px;
                    margin-top: 82px;
                }

                .sr-only {
                    position: absolute;
                    width: 1px;
                    height: 1px;
                    padding: 0;
                    margin: -1px;
                    overflow: hidden;
                    clip: rect(0, 0, 0, 0);
                    white-space: nowrap;
                    border: 0;
                }

                @keyframes shimmer {
                    from { background-position: 200% 0; }
                    to { background-position: -200% 0; }
                }

                @media (max-width: 699px) {
                    .section-heading-row {
                        display: block;
                        margin-bottom: 24px;
                    }

                    .desktop-heading {
                        display: none;
                    }

                    .mobile-heading {
                        display: inline;
                    }

                    .section-heading-row h2 {
                        max-width: 100%;
                        margin: 0 0 10px;
                        font-size: 30px;
                        line-height: 1.08;
                        letter-spacing: -0.02em;
                    }

                    .section-heading-row p {
                        max-width: 100%;
                        font-size: 15px;
                        line-height: 1.45;
                    }

                    .result-count {
                        display: block;
                        margin-top: 12px;
                    }

                    .controls {
                        display: flex;
                        flex-direction: column;
                        align-items: stretch;
                        gap: 10px;
                    }

                    .search-input,
                    .sort-select {
                        width: 100%;
                        min-width: 0;
                    }

                    .course-card {
                        width: 100%;
                        min-height: 0;
                        padding: 22px;
                    }

                    .course-card h3 {
                        margin-top: 14px;
                        font-size: 23px;
                    }

                    .card-bottom {
                        padding-top: 28px;
                    }

                    .country-warning {
                        align-items: flex-start;
                        flex-direction: column;
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .course-card,
                    .skeleton {
                        animation: none;
                        transition: none;
                    }
                }
            `}</style>

            <div className="section-heading-row">
                <div>
                    <h2 id="skillpath-courses-heading">
                        <span className="desktop-heading">
                            Practical paths for building, creating, and growing.
                        </span>
                        <span className="mobile-heading">
                            Find your next useful skill.
                        </span>
                    </h2>
                    <p>
                        Focused courses for turning useful ideas into real work.
                    </p>
                </div>

                {coursesStatus === "success" && (
                    <div className="result-count" aria-live="polite">
                        {visibleCourses.length}{" "}
                        {visibleCourses.length === 1 ? "course" : "courses"}{" "}
                        available
                    </div>
                )}
            </div>

            {coursesStatus === "success" && courses.length > 0 && (
                <div className="controls">
                    <label className="sr-only" htmlFor="course-search">
                        Search courses
                    </label>
                    <input
                        id="course-search"
                        className="search-input"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search courses or topics"
                    />

                    <label className="sr-only" htmlFor="course-sort">
                        Sort courses
                    </label>
                    <select
                        id="course-sort"
                        className="sort-select"
                        value={sort}
                        onChange={(event) => setSort(event.target.value)}
                    >
                        <option value="featured">Sort: Featured</option>
                        <option value="price-low">Price: low to high</option>
                        <option value="price-high">Price: high to low</option>
                    </select>
                </div>
            )}

            {countryStatus === "error" && coursesStatus === "success" && (
                <div className="country-warning" role="status">
                    <p>
                        Prices are temporarily shown in USD while we reconnect
                        to your region.
                    </p>
                    <button className="action-link" onClick={retryCountryOnly}>
                        Retry prices
                    </button>
                </div>
            )}

            {coursesStatus === "loading" && (
                <div
                    className="course-grid"
                    aria-busy="true"
                    aria-label="Loading courses"
                >
                    {Array.from({ length: 6 }).map((_, index) => (
                        <SkeletonCard key={index} radius={cardRadius} />
                    ))}
                </div>
            )}

            {coursesStatus === "error" && (
                <ErrorState onRetry={retryEverything} radius={cardRadius} />
            )}

            {coursesStatus === "success" && courses.length === 0 && (
                <div
                    className="state-panel empty-panel"
                    style={{ borderRadius: cardRadius }}
                >
                    <div>
                        <h3>No courses are available right now.</h3>
                        <p>
                            Try again in a moment and we'll look for new paths.
                        </p>
                        <button
                            className="action-link"
                            onClick={retryEverything}
                        >
                            Try again
                        </button>
                    </div>
                </div>
            )}

            {coursesStatus === "success" &&
                courses.length > 0 &&
                visibleCourses.length === 0 && (
                    <div
                        className="state-panel empty-panel"
                        style={{ borderRadius: cardRadius }}
                    >
                        <div>
                            <h3>No paths match that search.</h3>
                            <p>Try a different topic or clear the search.</p>
                            <button
                                className="action-link"
                                onClick={() => setSearch("")}
                            >
                                Clear search
                            </button>
                        </div>
                    </div>
                )}

            {coursesStatus === "success" && visibleCourses.length > 0 && (
                <div className="course-grid">
                    {visibleCourses.map((course) => (
                        <article
                            className="course-card"
                            key={course.courseCode}
                            style={{ borderRadius: cardRadius }}
                        >
                            <div className="card-meta">
                                <span className="category">
                                    {course.mainCategory}
                                </span>
                                <span className="type-label">
                                    · {course.courseType}
                                </span>
                                {course.refundable && (
                                    <span className="refund-badge">
                                        Refundable
                                    </span>
                                )}
                            </div>

                            <h3>{course.courseName}</h3>

                            <p className="description">{course.description}</p>

                            <div className="card-bottom">
                                <span className="price">
                                    {formatPrice(course, countryCode)}
                                </span>
                                <a
                                    className="card-link"
                                    href={`#${course.courseCode}`}
                                    aria-label={`View ${course.courseName}`}
                                >
                                    View course →
                                </a>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    )
}

SkillpathCourses.defaultProps = {
    accentColor: "#E7654F",
    cardRadius: 20,
}

addPropertyControls(SkillpathCourses, {
    accentColor: {
        type: ControlType.Color,
        title: "Accent",
    },
    cardRadius: {
        type: ControlType.Number,
        title: "Card Radius",
        min: 0,
        max: 40,
        step: 1,
        unit: "px",
    },
})
