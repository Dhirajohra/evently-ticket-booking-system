
import { useMemo, useState } from "react";
import "../App.css";
import Navbar from "../components/Navbar";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

const categories = [
  {
    name: "Music",
    description: "Concerts, live performances and festivals",
    icon: "♫",
    color: "music",
  },
  {
    name: "Technology",
    description: "Tech conferences, workshops and meetups",
    icon: "⌘",
    color: "tech",
  },
  {
    name: "Arts & Culture",
    description: "Art, design, theatre and exhibitions",
    icon: "✳",
    color: "art",
  },
  {
    name: "Community",
    description: "Networking, social events and gatherings",
    icon: "♡",
    color: "community",
  },
];

function HomePage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const filteredCategories = useMemo(() => {
    return categories.filter((category) => {
      const matchesSearch =
        category.name.toLowerCase().includes(search.toLowerCase()) ||
        category.description.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        activeCategory === "All" ||
        category.name === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [search, activeCategory]);

  return (
    <main>
      <Navbar />

      <section className="hero" id="discover">
        <div className="hero-content">
          <div className="eyebrow">
            <span className="eyebrow-dot"></span>
            MAKE ROOM FOR SOMETHING MEMORABLE
          </div>

          <h1>
            Good plans.
            <br />
            Great people.
            <br />
            <span>Unforgettable moments.</span>
          </h1>

          <p className="hero-description">
            Discover experiences worth looking forward to.
            Find exciting events, book your tickets, and
            make every moment count.
          </p>

          <div className="hero-actions">
            <a href="/events" className="primary-button">
              Explore Events <span>↗</span>
            </a>
            <a href="#how-it-works" className="secondary-button">
              How it works <span>→</span>
            </a>
          </div>

          <div className="hero-trust">
            <span>✦</span>
            One place for all your event experiences
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-orb orb-one"></div>
          <div className="visual-orb orb-two"></div>

          <div className="visual-label">
            <span className="live-indicator"></span>
            YOUR NEXT EXPERIENCE STARTS HERE
          </div>

          <div className="floating-card card-top">
            <div className="mini-icon">♫</div>
            <div>
              <strong>Live experiences</strong>
              <small>Music · Culture · More</small>
            </div>
          </div>

          <div className="main-visual-card">
            <div className="visual-card-top">
              <span>EVENTLY EXPERIENCE</span>
              <span>✳</span>
            </div>

            <div className="visual-card-art">
              <div className="art-circle circle-one"></div>
              <div className="art-circle circle-two"></div>
              <div className="art-circle circle-three"></div>
              <div className="art-star">✳</div>
            </div>

            <div className="visual-card-bottom">
              <div>
                <small>MAKE YOUR NEXT PLAN</small>
                <h3>Worth remembering.</h3>
              </div>
              <div className="visual-arrow">↗</div>
            </div>
          </div>

          <div className="floating-card card-bottom">
            <div className="mini-icon ticket-icon">▤</div>
            <div>
              <strong>Your plans, organized</strong>
              <small>Bookings all in one place</small>
            </div>
            <span className="check-icon">✓</span>
          </div>
        </div>
      </section>

      <section className="benefits">
        <div>
          <span className="benefit-icon">⌕</span>
          <div>
            <strong>Discover easily</strong>
            <small>Find events that interest you</small>
          </div>
        </div>
        <div>
          <span className="benefit-icon">▤</span>
          <div>
            <strong>Book conveniently</strong>
            <small>Reserve your tickets in one place</small>
          </div>
        </div>
        <div>
          <span className="benefit-icon">♡</span>
          <div>
            <strong>Stay organized</strong>
            <small>Keep track of your bookings</small>
          </div>
        </div>
      </section>

      <section className="categories-section" id="categories">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">FIND YOUR EXPERIENCE</span>
            <h2>Explore by interest<span>.</span></h2>
            <p>Whatever you're into, there's something waiting for you.</p>
          </div>
          <a href="#categories" className="view-all">
            Explore all <span>↗</span>
          </a>
        </div>

        <div className="category-search">
          <span>⌕</span>
          <input
            type="search"
            placeholder="Search interests and experiences..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="category-filters">
          {["All", ...categories.map((category) => category.name)].map(
            (category) => (
              <button
                key={category}
                className={
                  activeCategory === category ? "filter active" : "filter"
                }
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            )
          )}
        </div>

        <div className="category-grid">
          {filteredCategories.map((category, index) => (
            <article
              key={category.name}
              className={`category-card ${category.color}`}
            >
              <div className="category-card-top">
                <div className="category-icon">
                  {category.icon}
                </div>

                <span className="category-number">
                  0{index + 1}
                </span>
              </div>

              <div className="category-card-content">
                <span className="category-kicker">
                  EXPLORE EXPERIENCE
                </span>

                <h3>{category.name}</h3>

                <p>{category.description}</p>
              </div>

              <Link
                to={`/events?category=${encodeURIComponent(category.name)}`}
                className="category-card-arrow"
                aria-label={`Explore ${category.name} events`}
              >
                <ArrowUpRight size={20} />
              </Link>
            </article>
          ))}
        </div>
        

        {filteredCategories.length === 0 && (
          <p className="empty-search">
            No matching categories. Try another search.
          </p>
        )}
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-heading">
          <span className="section-eyebrow">SIMPLE FROM START TO FINISH</span>
          <h2>Three steps. Countless memories.</h2>
        </div>

        <div className="steps-grid">
          <article className="step-card">
            <span className="step-number">01</span>
            <div className="step-icon">⌕</div>
            <h3>Discover</h3>
            <p>Browse upcoming events and find experiences that excite you.</p>
          </article>

          <article className="step-card">
            <span className="step-number">02</span>
            <div className="step-icon">▤</div>
            <h3>Book</h3>
            <p>Select your tickets and reserve your place with ease.</p>
          </article>

          <article className="step-card">
            <span className="step-number">03</span>
            <div className="step-icon">✳</div>
            <h3>Experience</h3>
            <p>Manage your bookings and get ready for something memorable.</p>
          </article>
        </div>
      </section>

      <section className="bottom-cta">
        <div>
          <span>YOUR NEXT STORY STARTS HERE</span>
          <h2>Make plans worth remembering.</h2>
          <p>Explore. Connect. Experience something new.</p>
        </div>
        <a href="#categories" className="bottom-cta-button">
          Find an Event <span>↗</span>
        </a>
      </section>

      <footer className="footer">
        <a href="#" className="brand footer-brand">
          <span className="brand-icon">e</span>
          evently<span className="brand-dot">.</span>
        </a>
        <p>Bringing people together, one experience at a time.</p>
        <span>© {new Date().getFullYear()} Evently. All rights reserved.</span>
      </footer>
    </main>
  );
}

export default HomePage;
