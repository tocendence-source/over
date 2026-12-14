import { useState, type PointerEvent } from "react";
import { Observatory } from "./Observatory";
import "./exercises.css";

function Reset({ ru, onReset }: { ru: boolean; onReset: () => void }) {
  return (
    <button className="try-again" type="button" aria-label={ru ? "Сначала" : "Reset"} onClick={onReset}>
      <svg
        width="16"
        height="16"
        viewBox="0 0 20 20"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M3 10a7 7 0 1 0 2-5L3 7m0-5v5h5" />
      </svg>
      {ru ? "Сначала" : "Reset"}
    </button>
  );
}

const weekdays = [
  ["Пн", "Mon", 23],
  ["Вт", "Tue", 23],
  ["Ср", "Wed", 23],
  ["Чт", "Thu", 23],
  ["Пт", "Fri", 19],
] as const;

// Five-minute samples. Keep the quiet hours empty and vary the pulse within each session.
const signals = weekdays.map(([, , end], day) => {
  const bars = [];
  for (let i = 0; i < 24 * 12; i++) {
    const hour = i / 12;
    if ((hour < 8 || hour >= 9) && (hour < 18 || hour >= end)) continue;
    const height = 3 + Math.round(13 * Math.abs(Math.sin(i * 7.17 + day) * Math.cos(i * 2.97 - day)));
    bars.push("M" + (i * 2 + 1) + " " + (20 - height) + "v" + height * 2);
  }
  return bars.join("");
});

export function ActivityWeek({ ru }: { ru: boolean }) {
  const [choice, choose] = useState<number | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const solved = choice !== null && weekdays[choice][2] === 19;
  function inspect(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - left) / width;
    setHour(x < 0 || x > 1 ? null : Math.round(x * 24));
  }
  const feedback =
    choice === null
      ? ru
        ? "Учебный пример · 5 будних дней"
        : "Example · Five weekdays"
      : solved
        ? ru
          ? "Верно! В пятницу тишина с 19:00. В остальные дни — с 23:00."
          : "Exactly! Friday goes quiet at 19:00. The other days go on until 23:00."
        : ru
          ? "Здесь пишут до 23:00. Ищи более короткий вечерний всплеск."
          : "Messages continue until 23:00 here. Look for a shorter evening burst.";

  return (
    <div
      className="exercise week"
      role="group"
      aria-label={ru ? "Активность по дням" : "Activity by weekday"}
    >
      <div
        className="week-chart"
        onPointerMove={inspect}
        onPointerLeave={() => setHour(null)}
        onPointerCancel={() => setHour(null)}
      >
        <div className="week-hours" aria-hidden="true">
          {[0, 6, 12, 18, 24].map((h) => (
            <span key={h}>{h.toString().padStart(2, "0")}</span>
          ))}
        </div>
        {weekdays.map(([shortRu, shortEn, end], i) => (
          <button
            className="week-row"
            key={shortEn}
            type="button"
            aria-pressed={choice === i}
            aria-label={(ru ? shortRu : shortEn) + ", 08:00–09:00, 18:00–" + end + ":00"}
            onClick={() => choose(i)}
          >
            <span>{ru ? shortRu : shortEn}</span>
            <svg viewBox="0 0 576 40" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 20H576" stroke="#343433" strokeDasharray="2 4" />
              <path className="signal" d={signals[i]} stroke="currentColor" strokeWidth="1.6" />
              {solved && end === 19 && (
                <g className="lost-hours">
                  <rect
                    x="456"
                    y="6"
                    width="96"
                    height="28"
                    fill="#ffda001f"
                    stroke="currentColor"
                    strokeDasharray="5 4"
                  />
                </g>
              )}
            </svg>
          </button>
        ))}
        {hour !== null && (
          <div className="time-probe" aria-hidden="true" style={{ left: (hour / 24) * 100 + "%" }}>
            <span>{hour.toString().padStart(2, "0")}:00</span>
          </div>
        )}
      </div>
      <div className="exercise-note">
        <span role="status" className={solved ? "discovered" : ""}>
          {feedback}
        </span>
        <Reset
          ru={ru}
          onReset={() => {
            choose(null);
            setHour(null);
          }}
        />
      </div>
    </div>
  );
}

const snapshots = [
  { year: 2023, ru: "Строим обсерваторию", en: "Building the observatory" },
  { year: 2024, ru: "Первые наблюдения", en: "First observations" },
  { year: 2025, ru: "Новый телескоп", en: "A new telescope" },
];

export function SnapshotArchive({ ru }: { ru: boolean }) {
  const [index, select] = useState(snapshots.length - 1);
  const [found, setFound] = useState(false);
  const [open, setOpen] = useState(false);
  function travel(yearIndex: number) {
    select(yearIndex);
    setOpen(false);
  }
  const selected = snapshots[index];
  const title = ru ? selected.ru : selected.en;
  const reportAvailable = selected.year === 2024;
  const hint = found
    ? ru
      ? "Есть! В 2024 году ссылка ещё была, а в 2025 уже исчезла."
      : "Found it! The report link vanished between 2024 and 2025."
    : index === 0
      ? ru
        ? "Ещё слишком рано. Купол только строят."
        : "Too early. The dome is still under construction."
      : reportAvailable
        ? ru
          ? "Здесь есть вложение. Открой его."
          : "There’s an attachment here. Open it."
        : ru
          ? "Учебный архив · 3 снимка"
          : "Sample archive · Three snapshots";
  return (
    <div className="exercise snapshots" role="group" aria-label={ru ? "Учебный архив" : "Sample archive"}>
      <div className="snapshot-window">
        <Observatory years={snapshots.map((item) => item.year)} year={selected.year} ru={ru} select={travel} />
        <div className="snapshot-site">
          <span lang="en">POLAR</span>
          <strong aria-live="polite">{title}</strong>
          {reportAvailable && (
            <button
              type="button"
              className="report-link"
              aria-expanded={open}
              onClick={() => {
                setOpen(!open);
                setFound(true);
              }}
            >
              <svg
                width="16"
                height="18"
                viewBox="0 0 16 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <path d="M2 1h7l5 5v11H2zM9 1v5h5M5 10h6m-6 3h4" />
              </svg>
              {open ? (ru ? "Закрыть" : "Close") : ru ? "Отчёт · PDF" : "Report · PDF"}
            </button>
          )}
        </div>
        {reportAvailable && open && (
          <div className="report-sheet">
            <span lang="en">POLAR / 2024</span>
            <b>{ru ? "Персеиды" : "Perseids"}</b>
            <svg viewBox="0 0 130 72" fill="none" stroke="currentColor" aria-hidden="true">
              <circle cx="51" cy="32" r="29" strokeDasharray="2 3" />
              <path d="M0 32h130M51 0v64M12 62l15-13m36-28 7-6m5 32 27 16M24 10l9 7m7 31-6 9m53-36 28-8M76 33l16 1" />
              <circle cx="51" cy="32" r="4" fill="currentColor" />
            </svg>
            <span>12.08.2024</span>
          </div>
        )}
      </div>
      <div className="snapshot-track">
        <input
          type="range"
          min="0"
          max={snapshots.length - 1}
          step="1"
          value={index}
          onChange={(e) => travel(e.currentTarget.valueAsNumber)}
          aria-label={ru ? "Год снимка" : "Snapshot year"}
          aria-valuetext={String(selected.year)}
        />
        <div className="snapshot-years">
          {snapshots.map(({ year }, i) => (
            <button type="button" key={year} aria-pressed={i === index} onClick={() => travel(i)}>
              {year}
            </button>
          ))}
        </div>
      </div>
      <div className="exercise-note">
        <span role="status" className={found ? "discovered" : ""}>
          {hint}
        </span>
        <Reset
          ru={ru}
          onReset={() => {
            travel(snapshots.length - 1);
            setFound(false);
          }}
        />
      </div>
    </div>
  );
}
