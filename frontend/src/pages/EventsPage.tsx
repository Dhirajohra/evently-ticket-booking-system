
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Cpu,
  FilterX,
  MapPin,
  Music2,
  Palette,
  Search,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  Users,
  X,
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import Navbar from "../components/Navbar";


import {
  getUpcomingEvents,
  searchEvents,
  type EventItem,
} from "../services/events.service";

import "./EventsPage.css";

type SortOption = "date" | "price-low" | "price-high";

function getCategoryMeta(category: string) {
  const value = category.toLowerCase();

  if (value.includes("music") || value.includes("concert")) {
    return { icon: Music2, theme: "music" };
  }

  if (
    value.includes("tech") ||
    value.includes("conference") ||
    value.includes("workshop")
  ) {
    return { icon: Cpu, theme: "technology" };
  }

  if (
    value.includes("art") ||
    value.includes("culture") ||
    value.includes("design")
  ) {
    return { icon: Palette, theme: "arts" };
  }

  if (
    value.includes("community") ||
    value.includes("social")
  ) {
    return { icon: Users, theme: "community" };
  }

  return { icon: Sparkles, theme: "default" };
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatPrice(value: number | string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function EventCard({ event }: { event: EventItem }) {
  const meta = getCategoryMeta(event.category);
  const CategoryIcon = meta.icon;
  const soldOut = event.availableSeats <= 0;
  const [imageFailed, setImageFailed] = useState(false);
  const showCoverImage = Boolean(event.imageUrl) && !imageFailed;

  return (
    <article className="event-card">
      <div className={`event-art event-art-${meta.theme} ${
      showCoverImage ? "event-art-with-image" : ""
      }`}>
        {showCoverImage && (
          <img
            src={event.imageUrl!}
            alt={`${event.name} event cover`}
            className="event-cover-image"
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        )}

        {!showCoverImage && (
          <>
            <div className="event-art-decoration art-circle-a" />
            <div className="event-art-decoration art-circle-b" />
            <div className="event-art-decoration art-circle-c" />

            <div className="event-art-symbol">
              <CategoryIcon size={57} strokeWidth={1.3} />
            </div>
          </>
        )}

        <div className="event-art-header">
          <span className="event-art-brand">
            <span>e</span> EVENTLY
          </span>

          <span className="event-art-category">
            {event.category}
          </span>
        </div>

        <div className="event-art-footer">
          <span>AN EXPERIENCE TO REMEMBER</span>
          <span>✳</span>
        </div>

        {soldOut && (
          <span className="sold-out-overlay">SOLD OUT</span>
        )}
      </div>

      <div className="event-card-content">
        <div className="event-card-category">
          <span className="event-category-dot" />
          {event.category}
        </div>

        <h3>{event.name}</h3>

        <p className="event-card-description">
          {event.description ||
            "Discover an exciting experience and make memorable moments."}
        </p>

        <div className="event-card-info">
          <div>
            <CalendarDays size={15} />
            <span>{formatDate(event.startsAt)}</span>
          </div>

          <div>
            <Clock3 size={15} />
            <span>{formatTime(event.startsAt)}</span>
          </div>

          <div>
            <MapPin size={15} />
            <span title={event.venue}>{event.venue}</span>
          </div>
        </div>

        <div className="event-card-bottom">
          <div>
            <span className="event-price-label">TICKETS FROM</span>

            <strong className="event-price">
              {formatPrice(event.ticketPrice)}
            </strong>

            <span className="event-seats">
              {soldOut
                ? "Sold out"
                : event.availableSeats <= 10
                  ? `Only ${event.availableSeats} left`
                  : `${event.availableSeats} seats available`}
            </span>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="event-card-details-link"
          >
            View Details
            <ArrowUpRight size={17} />
          </Link>


        </div>
      </div>
    </article>
  );
}

function EventsPage() {
  const { isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedCategory = searchParams.get("category");

  const [events, setEvents] = useState<EventItem[]>([]);
  const [searchResults, setSearchResults] = useState<EventItem[]>([]);
  const [hasLoadedCatalog, setHasLoadedCatalog] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<SortOption>("date");



 useEffect(() => {
  if (!isAuthenticated) return;

  let active = true;

  getUpcomingEvents()
    .then((data) => {
      if (!active) return;

      setEvents(data);
      setError("");

      const matchingCategory = requestedCategory
        ? data.find(
            (event) =>
              event.category.toLowerCase() ===
              requestedCategory.trim().toLowerCase()
          )?.category
        : undefined;

      setCategory(matchingCategory ?? "All");
      setHasLoadedCatalog(true);
    })
    .catch(() => {
      if (active) {
        setError(
          "We couldn't load events. Check that the backend is running and try again."
        );
      }
    })
    .finally(() => {
      if (active) setIsLoading(false);
    });

  return () => {
    active = false;
  };
}, [isAuthenticated, requestedCategory]);

useEffect(() => {
  if (!isAuthenticated || !hasLoadedCatalog) return;

  let active = true;

  // Wait briefly after typing before sending the API request.
  const timer = window.setTimeout(() => {
    setIsLoading(true);
    setError("");

    searchEvents({
      search: search.trim(),
      category: category === "All" ? undefined : category,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
    })
      .then((data) => {
        if (!active) return;

        setSearchResults(data);
      })
      .catch(() => {
        if (!active) return;

        setSearchResults([]);
        setError(
          "We couldn't apply your search. Please check your date and price filters."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
  }, 300);

  return () => {
    active = false;
    window.clearTimeout(timer);
  };
}, [
  isAuthenticated,
  hasLoadedCatalog,
  search,
  category,
  startDate,
  endDate,
  minPrice,
  maxPrice,
]);

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(events.map((event) => event.category))
      ).sort(),
    ],
    [events]
  );

  const filteredEvents = useMemo(() => {
  const sorted = [...searchResults];

  return sorted.sort((a, b) => {
    if (sort === "price-low") {
      return Number(a.ticketPrice) - Number(b.ticketPrice);
    }

    if (sort === "price-high") {
      return Number(b.ticketPrice) - Number(a.ticketPrice);
    }

    return (
      new Date(a.startsAt).getTime() -
      new Date(b.startsAt).getTime()
    );
  });
}, [searchResults, sort]);

  function clearFilters() {
    setSearch("");
    setCategory("All");
    setStartDate("");
    setEndDate("");
    setMinPrice("");
    setMaxPrice("");
    setSort("date");
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <main className="events-page">
      <Navbar />

      <section className="events-hero">
        <div className="events-hero-inner">
          <div className="events-eyebrow">
            <Sparkles size={15} />
            FIND SOMETHING WORTH EXPERIENCING
          </div>

          <h1>
            Discover your next
            <br />
            <span>great experience.</span>
          </h1>

          <p>
            From live music to inspiring conferences,
            find events that make your time worthwhile.
          </p>

          <div className="events-hero-stats">
            <div>
              <strong>{events.length}</strong>
              <span>Upcoming events</span>
            </div>

            <div className="stats-divider" />

            <div>
              <strong>{categories.length - 1}</strong>
              <span>Categories</span>
            </div>

            <div className="stats-divider" />

            <div>
              <strong>One place</strong>
              <span>For your experiences</span>
            </div>
          </div>
        </div>

        <div className="events-hero-decoration">
          <div className="events-hero-ring ring-one" />
          <div className="events-hero-ring ring-two" />
          <Sparkles size={75} strokeWidth={0.9} />
        </div>
      </section>

      <section className="events-content">
        <div className="events-section-heading">
          <div>
            <span className="events-section-kicker">
              EXPLORE WHAT'S HAPPENING
            </span>
            <h2>Upcoming events<span>.</span></h2>
            <p>Find your next reason to get excited.</p>
          </div>

          <div className="events-result-count">
            <Ticket size={17} />
            {isLoading ? "Loading..." : `${filteredEvents.length} events found`}
          </div>
        </div>

        <div className="events-filter-panel">
          <div className="events-search">
            <Search size={19} />

            <input
              type="search"
              placeholder="Search events, venues or categories..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="events-filter-heading">
            <span>
              <SlidersHorizontal size={16} />
              FILTER EVENTS
            </span>

            <button type="button" onClick={clearFilters}>
              <FilterX size={15} />
              Clear filters
            </button>
          </div>

          <div className="events-filter-grid">
            <label>
              <span>Category</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>

            <label>
              <span>From date</span>
              <input
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </label>

            <label>
              <span>To date</span>
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </label>

            <label>
              <span>Minimum price (₹)</span>
              <input
                type="number"
                min="0"
                placeholder="Any"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
              />
            </label>

            <label>
              <span>Maximum price (₹)</span>
              <input
                type="number"
                min="0"
                placeholder="Any"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
              />
            </label>

            <label>
              <span>Sort by</span>
              <select
                value={sort}
                onChange={(event) =>
                  setSort(event.target.value as SortOption)
                }
              >
                <option value="date">Upcoming first</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </label>
          </div>
        </div>

        {error && (
          <div className="events-error">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
          </div>
        )}

        {isLoading && (
          <div className="events-grid">
            {[1, 2, 3].map((item) => (
              <div className="event-skeleton" key={item}>
                <div className="skeleton-art" />
                <div className="skeleton-line wide" />
                <div className="skeleton-line" />
                <div className="skeleton-line short" />
              </div>
            ))}
          </div>
        )}

        {!isLoading && !error && filteredEvents.length > 0 && (
          <div className="events-grid">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
              />
            ))}
          </div>
        )}

        {!isLoading && !error && filteredEvents.length === 0 && (
          <div className="events-empty">
            <div className="empty-icon">
              <Search size={30} />
            </div>

            <h3>No events found</h3>

            <p>
              Try changing your search or filters to discover more events.
            </p>

            <button type="button" onClick={clearFilters}>
              Clear all filters
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </section>

      <footer className="events-footer">
        <Link to="/" className="events-brand">
          <span className="events-brand-icon">e</span>
          evently<span>.</span>
        </Link>

        <p>Bringing people together, one experience at a time.</p>

        <span>© {new Date().getFullYear()} Evently</span>
      </footer>

      
    </main>
  );
}

export default EventsPage;
