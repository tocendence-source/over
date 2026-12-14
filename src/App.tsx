import { TiltProvider } from "./components/TiltControl";
import { Component, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Header } from "@/components/Header";
import { Home } from "@/pages/Home";
import { NotFoundPage, SystemDetailPage } from "@/pages/Detail";
import { useRoute, Link } from "@/lib/router";
import { ChannelPosts } from "@/pages/shkolodrive/ChannelPosts";
import { getSystem, postsPath } from "@/data/systems";
import { Arrow } from "./components/Icons";

const sections = new Map([
  ["/", ""],
  ["/systems", "Projects"],
  ["/methodology", "Method"],
  ["/operator", "About me"],
  ["/network", "Community"],
  ["/contact", "Contact"],
]);

class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main className="wrap fallback">
          <h1>The page couldn't load.</h1>
          <button className="action" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </main>
      );
    return this.props.children;
  }
}

export default function App() {
  const path = useRoute();
  const home = sections.has(path);
  const posts = path === postsPath;
  const project = getSystem(posts ? "shkolodrive" : /^\/systems\/([^/]+)$/.exec(path)?.[1]);
  const [active, setActive] = useState("");
  const previous = useRef(path);
  useLayoutEffect(() => {
    const title = posts
      ? "ShkoloDrive · Selected posts"
      : (sections.get(path) ?? project?.name ?? "Page not found");
    document.title = title ? title + " — Over" : "Over — Independent OSINT researcher";
    const target = document.getElementById(home && path !== "/" ? path.slice(1) : "main");
    const withinHome = home && previous.current !== path && sections.has(previous.current);
    previous.current = path;
    target?.scrollIntoView({ behavior: withinHome ? "auto" : "instant", block: "start" });
    if (location.hash) target?.focus({ preventScroll: true });
  }, [path, home, project]);

  useEffect(() => {
    if (!home) return;
    const blocks = Array.from(document.querySelectorAll("main > section"));
    const track = () => {
      const current = blocks.filter((el) => el.getBoundingClientRect().top <= innerHeight * 0.36).pop();
      setActive("/" + current?.id);
    };
    track();
    window.addEventListener("scroll", track, { passive: true });
    return () => window.removeEventListener("scroll", track);
  }, [home]);

  return (
    <PageBoundary>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <Header active={home ? active : project ? "/systems" : ""} />
      <main id="main" tabIndex={-1}>
        <TiltProvider view={home ? "home" : path}>
          {home ? (
            <Home />
          ) : posts && project ? (
            <ChannelPosts system={project} />
          ) : project ? (
            <SystemDetailPage key={path} system={project} />
          ) : (
            <NotFoundPage />
          )}
        </TiltProvider>
      </main>
      <footer className="wrap">
        <span>© {new Date().getFullYear()} New_Over</span>
        <Link to={home ? "/" : "/systems"}>
          {home ? "Back to top" : "All projects"}
          <Arrow direction="up" />
        </Link>
      </footer>
    </PageBoundary>
  );
}
