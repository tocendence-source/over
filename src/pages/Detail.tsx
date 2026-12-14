import { TiltControl } from "@/components/TiltControl";
import { ProjectArt } from "@/components/ProjectArt";
import { postsPath, systemNeighbours } from "@/data/systems";
import { destinations } from "@/data/contacts";
import type { System } from "@/types/content";
import { Link } from "@/lib/router";
import { Arrow } from "@/components/Icons";

export function SystemDetailPage({ system }: { system: System }) {
  const { prev, next } = systemNeighbours(system.id);
  const archived = system.status === "archive";
  return (
    <article className="wrap detail">
      <Link className="plain" to="/systems">
        <Arrow direction="left" />
        All projects
      </Link>
      <div className="columns">
        <div>
          <h1>{system.name}</h1>
          <p className="category">
            {system.category}
            {archived && " · Archived"}
          </p>
          <p>{system.detail}</p>
          {system.linkNote && <p className="notice">{system.linkNote}</p>}
          <div className="links">
            {system.id === "shkolodrive" ? (
              <Link className="action" to={postsPath}>
                Read selected posts <Arrow direction="right" />
              </Link>
            ) : (
              <Link className="action" to={archived ? destinations.operator.url : system.external.url}>
                {archived ? "Ask me about CISLOG" : "Open in Telegram"} <Arrow />
              </Link>
            )}
            {system.secondary ? (
              <Link to={system.secondary.url}>
                Join the channel <Arrow />
              </Link>
            ) : archived ? (
              <Link to={system.external.url}>
                Original link (VPN) <Arrow />
              </Link>
            ) : (
              <Link to={destinations.operator.url}>
                Ask a question <Arrow />
              </Link>
            )}
          </div>
          {system.id === "shkolodrive" && (
            <Link className="plain" to={system.external.url}>
              ShkoloDrive adapter <Arrow />
            </Link>
          )}
          <ul>
            {system.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>
        <div className="detail-visual">
          <ProjectArt className="detail-art" system={system} />
          <TiltControl inline />
        </div>
      </div>
      <nav aria-label="Other projects">
        {prev && (
          <Link to={prev.href}>
            <Arrow direction="left" />
            {prev.name}
          </Link>
        )}
        {next && (
          <Link to={next.href}>
            {next.name}
            <Arrow direction="right" />
          </Link>
        )}
      </nav>
    </article>
  );
}

export function NotFoundPage() {
  return (
    <div className="wrap fallback">
      <h1>Page not found</h1>
      <Link className="action" to="/systems">
        All projects <Arrow direction="right" />
      </Link>
    </div>
  );
}
