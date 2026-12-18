import { useRef } from "react";

type Props = {
  years: number[];
  year: number;
  ru: boolean;
  select: (index: number) => void;
};

const plate = (year: number) => "/images/shkolodrive/polar-" + year + ".webp";

export function Observatory({ years, year, ru, select }: Props) {
  const viewer = useRef<HTMLDialogElement>(null);
  const label = ru ? "Обсерватория POLAR" : "POLAR Observatory";
  const description = {
    2023: ru ? "Строительный кран и каркас купола" : "A crane lifting the dome frame",
    2024: ru ? "Первый телескоп в лунном свете" : "The first telescope in moonlight",
    2025: ru ? "Новый телескоп на закате" : "The new telescope at sunset",
  }[year];
  return (
    <>
      <div className="observatory" aria-hidden="true">
        <img
          key={year}
          src={plate(year)}
          alt=""
          width="1800"
          height="750"
          loading="lazy"
          className="present"
        />
      </div>
      <button
        type="button"
        className="polar-expand"
        aria-haspopup="dialog"
        aria-label={ru ? "Рассмотреть обсерваторию" : "Enlarge observatory"}
        onClick={(event) => {
          // Native dialog close restores the element focused before showModal().
          // Pointer activation does not reliably focus the initiating button.
          event.currentTarget.focus({ preventScroll: true });
          viewer.current?.showModal();
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path d="M2 7V2h5m6 0h5v5m0 6v5h-5m-6 0H2v-5M2 2l5 5m6 6 5 5" />
        </svg>
      </button>
      <dialog
        className="polar-view"
        ref={viewer}
        aria-label={label}
        onClick={(e) => {
          if (e.target === e.currentTarget) viewer.current?.close();
        }}
      >
        <div className="polar-toolbar">
          <strong>{label}</strong>
          <button type="button" aria-label={ru ? "Закрыть" : "Close"} onClick={() => viewer.current?.close()}>
            <svg
              width="22"
              height="22"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M3 3l14 14M17 3 3 17" />
            </svg>
          </button>
        </div>
        <div className="polar-panorama" tabIndex={0} role="region" aria-label={description}>
          <img src={plate(year)} alt={description} width="1800" height="750" loading="lazy" />
        </div>
        <div className="polar-dates">
          {years.map((date, index) => (
            <button key={date} type="button" aria-pressed={date === year} onClick={() => select(index)}>
              {date}
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
