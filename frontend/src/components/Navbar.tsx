import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Compass,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";


import { useAuth } from "../context/useAuth";
import "./Navbar.css";

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  function closeMenu() {
    setMenuOpen(false);
  }

  function handleLogout() {
    logout();
    closeMenu();
    navigate("/");
  }

  const displayName =
    user?.name || user?.email?.split("@")[0] || "Account";

  return (
    <header className="site-navbar">
      <div className="site-navbar__inner">
        <Link
          to="/"
          className="site-navbar__logo"
          onClick={closeMenu}
        >
          <span className="site-navbar__logo-icon">
            <CalendarDays size={22} />
          </span>
          <span>evently</span>
        </Link>

        <button
          type="button"
          className="site-navbar__mobile-toggle"
          onClick={() => setMenuOpen((current) => !current)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>

        <nav
          className={`site-navbar__content ${
            menuOpen ? "is-open" : ""
          }`}
        >
          <div className="site-navbar__links">
            <Link
              to="/"
              className="site-navbar__link"
              onClick={closeMenu}
            >
              Home
            </Link>
            {isAuthenticated && (
            <Link
              to="/bookings"
              className="site-navbar__link"
              onClick={closeMenu}
            >
                <ClipboardList size={17} />
                My Bookings
              </Link>
            )}

            {isAuthenticated && (
              <Link
                to="/events"
                className="site-navbar__link"
                onClick={closeMenu}
              >
                <Compass size={17} />
                Explore Events
              </Link>
            )}

            {isAuthenticated && user?.role === "ADMIN" && (
              <Link
                to="/admin"
                className="site-navbar__link"
                onClick={closeMenu}
              >
                <LayoutDashboard size={17} />
                Dashboard
              </Link>
            )}
          </div>

          <div className="site-navbar__actions">
            {isAuthenticated ? (
              <>
                <div className="site-navbar__user">
                  <span className="site-navbar__avatar">
                    {displayName.charAt(0).toUpperCase()}
                  </span>

                  <span className="site-navbar__user-details">
                    <strong>{displayName}</strong>
                    <small>{user?.role}</small>
                  </span>
                </div>

                <button
                  type="button"
                  className="site-navbar__logout"
                  onClick={handleLogout}
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="site-navbar__login"
                  onClick={closeMenu}
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  className="site-navbar__signup"
                  onClick={closeMenu}
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;