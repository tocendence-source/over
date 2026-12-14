import { useEffect, useRef, useState } from "react";
import { Arrow } from "@/components/Icons";
import { ProjectArt } from "@/components/ProjectArt";
import { TiltControl } from "@/components/TiltControl";
import { useMotion } from "@/components/Motion";
import { destinations } from "@/data/contacts";
import { Link } from "@/lib/router";
import type { System } from "@/types/content";
import { posts } from "./posts";
import { ActivityWeek, SnapshotArchive } from "./Exercises";
import "./channel.css";

type Language = "ru" | "en";

function Message({ post, language }: { post: (typeof posts)[number]; language: Language }) {
  const copy = post[language];
  const date = new Date(post.date).toLocaleDateString(language === "ru" ? "ru-RU" : "en-GB", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  return (
    <article className="dispatch" aria-labelledby={"post-" + post.id} tabIndex={-1}>
      <div className="dispatch-byline">
        <img src="/images/shkolodrive.webp" width="36" height="36" alt="" />
        <strong>{language === "ru" ? "ШколоДрайв" : "ShkoloDrive"}</strong>
        <time dateTime={post.date}>{date}</time>
      </div>
      <img
        className="dispatch-image"
        src={"/images/shkolodrive/" + post.image}
        width={post.width}
        height={post.height}
        alt={post.topic}
        loading={post === posts[0] ? "eager" : "lazy"}
      />
      <div className="dispatch-copy">
        <h2 id={"post-" + post.id}>{copy.title}</h2>
        <p>{copy.intro}</p>
        <p className="dispatch-question">{copy.question}</p>
        {post.exercise === "week" ? (
          <ActivityWeek ru={language === "ru"} />
        ) : (
          <SnapshotArchive ru={language === "ru"} />
        )}
        <details>
          <summary>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path d="M1.8 12Q12-3.2 22.2 12Q12 27.2 1.8 12Z" />
              <circle cx="12" cy="12" r="3.4" />
            </svg>
            <span className="when-closed">{copy.reveal}</span>
            <span className="when-open">{language === "ru" ? "Свернуть" : "Collapse"}</span>
          </summary>
          <div className="dispatch-answer">
            {copy.answer.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </details>
        <div className="dispatch-meta">
          <span>#{post.topic.replace(" ", "")}</span>
          <time dateTime={post.date}>{post.date.slice(11, 16)}</time>
        </div>
      </div>
    </article>
  );
}

export function ChannelPosts({ system }: { system: System }) {
  const [language, setLanguage] = useState<Language>("ru");
  const [current, setCurrent] = useState(0);
  const stream = useRef<HTMLDivElement>(null);
  const { moving } = useMotion();
  const ru = language === "ru";

  useEffect(() => {
    const messages = stream.current!.querySelectorAll("article");
    const follow = () => {
      let index = 0;
      messages.forEach((node, i) => {
        if (node.getBoundingClientRect().top < innerHeight * 0.45) index = i;
      });
      setCurrent(index);
    };
    const resize = new ResizeObserver(follow);
    resize.observe(stream.current!);
    window.addEventListener("scroll", follow, { passive: true });
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", follow);
    };
  }, []);

  function jump(index: number) {
    const message = stream.current!.querySelectorAll("article")[index];
    message.focus({ preventScroll: true });
    message.scrollIntoView({ behavior: moving ? "smooth" : "instant", block: "start" });
  }

  return (
    <div className="wrap channel" lang={language}>
      <div className="channel-side">
        <div className="channel-tools">
          <Link className="plain" to={system.href}>
            <Arrow direction="left" />
            {ru ? "О проекте" : "Project details"}
          </Link>
          <div className="channel-language" role="group" aria-label={ru ? "Язык постов" : "Post language"}>
            {(["ru", "en"] as const).map((key) => (
              <button
                key={key}
                type="button"
                lang={key}
                aria-label={key === "ru" ? "RU — Русский" : "EN — English"}
                aria-pressed={key === language}
                onClick={() => setLanguage(key)}
              >
                {key.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <h1>{system.name}</h1>
        <p className="channel-caption">
          {ru ? "Избранные посты в сокращении" : "Selected posts, abridged and translated"}
        </p>
        <div className="channel-portrait">
          <ProjectArt className="channel-art" system={system} action={ru ? "Открыть глаз" : undefined} />
          <TiltControl inline />
        </div>
        <nav className="channel-toc" aria-label={ru ? "К посту" : "Jump to post"}>
          {posts.map((post, index) => (
            <button
              type="button"
              key={post.id}
              aria-current={current === index ? "location" : undefined}
              onClick={() => jump(index)}
            >
              <span aria-hidden="true">0{index + 1}</span>
              {post[language].title}
              <Arrow direction="down" />
            </button>
          ))}
        </nav>
      </div>
      <div className="channel-stream" ref={stream}>
        {posts.map((post) => (
          <Message key={post.id} post={post} language={language} />
        ))}
        <section className="channel-end">
          <svg className="flight" width="266" height="86" viewBox="0 0 266 86" fill="none" aria-hidden="true">
            <path
              d="M5 48C48 104 161 46 113 21C71-1 54 135 213 37"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            <path
              fill="currentColor"
              d="M201 24 260 3q5-2 4 4l-13 55q-1 5-6 2l-20-16 25-30-32 26-16-11q-8-5-1-9Z"
            />
          </svg>
          <h2>{ru ? "Дальше в Telegram" : "Keep reading on Telegram"}</h2>
          <p>
            {ru
              ? "Полные разборы и новые задания выходят в «ШколоДрайве»."
              : "Join ShkoloDrive for full case studies and new challenges."}
          </p>
          <Link className="action" to={destinations.shkolodriveChannel.url}>
            {ru ? "Подписаться на канал" : "Join ShkoloDrive"} <Arrow />
          </Link>
        </section>
      </div>
    </div>
  );
}
