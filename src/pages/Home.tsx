import { useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  MapPin,
  Menu,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Brand } from "../components/Brand";
import { EmptyState } from "../components/EmptyState";

const navigation = [
  ["Home", "#home"],
  ["About", "#about"],
  ["Ministries", "#ministries"],
  ["Activities", "#activities"],
  ["Contact", "#contact"],
] as const;

function PublicHeader() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header className="site-header">
      <div className="public-nav">
        <Brand />
        <button
          ref={toggle}
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="public-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? (
            <X size={22} aria-hidden="true" />
          ) : (
            <Menu size={22} aria-hidden="true" />
          )}
          {open ? "Close" : "Menu"}
        </button>
        <nav
          id="public-menu"
          className={"public-menu" + (open ? " is-open" : "")}
          aria-label="Main navigation"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              toggle.current?.focus();
            }
          }}
        >
          {navigation.map(([label, href]) => (
            <a
              key={href}
              href={href}
              aria-current={href === "#home" ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}
          <Link
            className="btn primary"
            to="/attendance"
            onClick={() => setOpen(false)}
          >
            Visitor check-in
          </Link>
        </nav>
      </div>
    </header>
  );
}

function ChurchPhotograph() {
  const [missing, setMissing] = useState(false);
  return (
    <div className={"church-photograph" + (missing ? " is-placeholder" : "")}>
      {missing ? (
        <div
          className="photo-placeholder"
          role="img"
          aria-label="Church photograph coming soon"
        >
          <span>IRM Ministries Cupang</span>
          <p>A glimpse of our church, coming soon.</p>
        </div>
      ) : (
        <img
          src="/images/church-hero.png"
          alt="The exterior of IRM Ministries Cupang church"
          width={1080}
          height={1000}
          fetchPriority="high"
          onError={() => setMissing(true)}
        />
      )}
    </div>
  );
}

function MinistryPlaceholder({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <article className="ministry-placeholder">
      <h3>{title}</h3>
      <p>{children}</p>
      <span className="pending-label">Details to be confirmed</span>
    </article>
  );
}

export function Home() {
  return (
    <div className="public-site" id="home">
      <a className="skip-link" href="#public-content">
        Skip to content
      </a>
      <PublicHeader />
      <main id="public-content" tabIndex={-1}>
        <section className="public-hero" aria-labelledby="welcome-heading">
          <ChurchPhotograph />
          <div className="welcome-invitation">
            <h1 id="welcome-heading">Welcome to IRM Ministries Cupang</h1>
            <p>
              A place to grow in faith, build meaningful connections, and
              worship together.
            </p>
            <div className="actions">
              <a className="btn primary" href="#visit">
                Join Us
              </a>
              <a className="btn secondary" href="#about">
                Learn About Us
              </a>
            </div>
          </div>
        </section>
        <section
          className="about-section"
          id="about"
          aria-labelledby="about-heading"
        >
          <div className="container">
            <h2 id="about-heading">A church community. A place to belong.</h2>
            <p>More about our church will be shared here soon.</p>
          </div>
        </section>
        <section
          className="public-section container"
          id="ministries"
          aria-labelledby="ministries-heading"
        >
          <div className="section-heading">
            <h2 id="ministries-heading">Find your place in community.</h2>
            <p>
              Explore ministries and fellowship opportunities as information
              becomes available.
            </p>
          </div>
          <div className="ministry-list">
            <MinistryPlaceholder title="Ministry information">
              Confirmed ministry names and ways to take part will be listed
              here.
            </MinistryPlaceholder>
            <MinistryPlaceholder title="Fellowship information">
              Group details and opportunities to connect will be shared here.
            </MinistryPlaceholder>
          </div>
        </section>
        <section
          className="activities-section"
          id="activities"
          aria-labelledby="activities-heading"
        >
          <div className="container activities-layout">
            <div className="section-heading">
              <h2 id="activities-heading">Life together.</h2>
              <p>
                Upcoming activities and church gatherings, all in one place.
              </p>
            </div>
            <div className="activities-empty">
              <EmptyState
                icon={CalendarDays}
                title="Activities will be shared here"
              >
                Event names, dates, times and locations will appear here once
                confirmed by the church.
              </EmptyState>
            </div>
          </div>
        </section>
        <section
          className="public-section container visit-section"
          id="visit"
          aria-labelledby="visit-heading"
        >
          <div className="section-heading">
            <h2 id="visit-heading">Plan your visit.</h2>
            <p>
              We look forward to welcoming you. Gathering details will be added
              once confirmed.
            </p>
          </div>
          <dl className="visit-details">
            <div>
              <dt>
                <Clock3 size={22} aria-hidden="true" />
                Worship schedule
              </dt>
              <dd>To be confirmed</dd>
              <dd className="detail-note">
                Service days and times will be published here.
              </dd>
            </div>
            <div>
              <dt>
                <MapPin size={22} aria-hidden="true" />
                Church location
              </dt>
              <dd>Address coming soon</dd>
              <dd className="detail-note">
                The confirmed address and directions will be added here.
              </dd>
            </div>
          </dl>
          <div className="checkin-note">
            <p>Joining us today?</p>
            <Link className="text-link" to="/attendance">
              Open visitor check-in <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <small>
              Check-in preview only. No information is sent or stored.
            </small>
          </div>
        </section>
      </main>
      <footer className="public-footer" id="contact">
        <div className="container footer-main">
          <div>
            <Brand light />
            <p>Growing together in faith.</p>
          </div>
          <div>
            <h2>Get in touch</h2>
            <p>Email and phone details coming soon.</p>
            <p className="social-placeholder">
              Facebook &amp; Instagram links to be confirmed.
            </p>
          </div>
          <nav aria-label="Footer navigation">
            {navigation.slice(1).map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
        </div>
        <div className="container footer-bottom">
          <small>&copy; {new Date().getFullYear()} IRM Ministries Cupang</small>
          <Link to="/admin/login">
            Church personnel <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </div>
  );
}
