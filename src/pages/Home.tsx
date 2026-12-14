import { TiltControl } from "@/components/TiltControl";
import { ProjectArt } from "@/components/ProjectArt";
import { useState, useEffect, useRef } from "react";
import { Link } from "@/lib/router";
import { postsPath, systems } from "@/data/systems";
import { stages, confidenceTiers } from "@/data/methodology";
import { destinations } from "@/data/contacts";
import { CopyButton } from "@/components/ui/CopyButton";
import { Arrow, Wordmark } from "@/components/Icons";
import { Eclipse } from "@/components/Eclipse";
import { DecodedHeading } from "@/components/DecodedHeading";

function Projects() {
  const [selected, select] = useState(systems[0]);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const rows = Array.from(list.current!.children);
    const follow = () => {
      const bounds = list.current!.getBoundingClientRect();
      if (bounds.top > innerHeight || bounds.bottom < 0 || list.current!.matches(":focus-within")) return;
      const index = rows.findIndex((row) => row.getBoundingClientRect().bottom > innerHeight * 0.55);
      select(systems[index < 0 ? systems.length - 1 : index]);
    };
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, []);
  return (
    <section className="projects wrap chapter" id="systems" tabIndex={-1}>
      <DecodedHeading>Selected projects</DecodedHeading>
      <TiltControl inline />
      <div className="project-index">
        <ProjectArt system={selected} className="plates" />
        <ul ref={list}>
          {systems.map((item) => (
            <li
              key={item.id}
              className={selected === item ? "selected" : ""}
              onPointerMove={() => select(item)}
              onFocus={() => select(item)}
            >
              <ProjectArt system={item} className="project-thumb" />
              <Link className="project-title" to={item.href}>
                <h3>{item.name}</h3>
                <Arrow direction="right" />
              </Link>
              <p>{item.description}</p>
              <div className="links">
                <Link to={item.href} ariaLabel={"Details for " + item.name}>
                  Details
                </Link>
                {item.id === "shkolodrive" && (
                  <Link to={postsPath} className="posts-link">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M7 4h10a4 4 0 014 4v7a4 4 0 01-4 4H9l-6 3V8a4 4 0 014-4Z" />
                      <path d="M7 10h10M7 14h6" />
                    </svg>
                    Read posts
                  </Link>
                )}
                {item.status === "active" ? (
                  <Link to={item.external.url} ariaLabel={"Open " + item.name + " in Telegram"}>
                    Telegram <Arrow />
                  </Link>
                ) : (
                  <span>Archived</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Method() {
  return (
    <section className="method chapter" id="methodology" tabIndex={-1}>
      <div className="wrap columns">
        <div>
          <DecodedHeading>My method</DecodedHeading>
          <p className="lead">
            Two accounts can share a username. How do I know whether they belong to the same person?
          </p>
        </div>
        <div className="stages">
          {stages.map((stage, i) => (
            <details key={stage.id} open={i === 0}>
              <summary>
                <span>{stage.index}</span>
                {stage.title}
              </summary>
              <p>{stage.detail}</p>
            </details>
          ))}
          <details className="confidence">
            <summary>How I rate confidence</summary>
            <dl>
              {confidenceTiers.map((tier) => (
                <div key={tier.id}>
                  <dt>{tier.label}</dt>
                  <dd>{tier.copy}</dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="wrap chapter columns about" id="operator" tabIndex={-1}>
      <div className="portrait">
        <img
          src="/images/new-over.jpg"
          alt="New_Over’s Telegram avatar, a figure reaching into a shaft of light"
          loading="lazy"
        />
      </div>
      <div>
        <DecodedHeading>About me</DecodedHeading>
        <p className="lead">
          I’m Over. I run the OverNetting bot and write about my investigations on ShkoloDrive.
        </p>
        <p>
          I’m interested in the details that change a conclusion. A date, a location or a second source can
          turn an apparent match into two unrelated stories.
        </p>
        <div id="network" tabIndex={-1}>
          <h3>Community</h3>
          <p>
            I founded the OVER community for people who work with open sources. We compare notes on cases,
            discuss research methods and share tools.
          </p>
          <Link className="plain" to={destinations.adapter.url}>
            Find the community on Telegram <Arrow />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function Home() {
  return (
    <>
      <section id="entry" tabIndex={-1}>
        <div className="cover">
          <Eclipse />
          <div className="intro">
            <Wordmark />
            <p>
              I’m an independent OSINT researcher.
              <br />I build tools and share my methods.
            </p>
            <Link to="/systems" className="action">
              View projects <Arrow direction="down" />
            </Link>
          </div>
          <Link to="/systems" className="scroll">
            <span aria-hidden="true" />
            Scroll to explore
          </Link>
        </div>
      </section>
      <Projects />
      <Method />
      <About />
      <section className="wrap contact chapter" id="contact" tabIndex={-1}>
        <DecodedHeading>Get in touch</DecodedHeading>
        <p>Have a question about a project? Message me on Telegram.</p>
        {[destinations.operator, destinations.alternate].map(({ url, handle }, i) => (
          <div className="address" key={handle}>
            <Link to={url} ariaLabel={"Message " + handle + " on Telegram"}>
              {handle}
              <Arrow />
            </Link>
            <CopyButton value={handle} />
            {i > 0 && <span>Alternate</span>}
          </div>
        ))}
      </section>
    </>
  );
}
