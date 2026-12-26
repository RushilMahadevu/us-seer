"use client";

import Link from "next/link";
import { HeartbeatIcon } from "@phosphor-icons/react/dist/csr/Heartbeat";
import { ArrowUpIcon } from "@phosphor-icons/react/dist/csr/ArrowUp";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight";
import { pathFor, VERSION, type Panel, type StudySpec } from "./core";
import s from "./Footer.module.css";

function Contours() {
  return (
    <svg
      className={s.contours}
      viewBox="0 0 1440 150"
      preserveAspectRatio="none"
      aria-hidden
    >
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          d={`M-20 ${62 + i * 4} C215 ${-95 + i * 8} 302 ${202 - i * 3} 556 ${92 + i * 2.4} S860 ${166 + i * 2} 1050 ${80 + i * 3.3} S1270 ${-18 + i * 6} 1470 ${67 + i * 2.7}`}
        />
      ))}
    </svg>
  );
}

function Separator() {
  return (
    <div className={s.separator} aria-hidden>
      <svg width="64" height="24" viewBox="0 0 64 24" fill="none">
        <path
          d="M0 12H18L23 7L29 19L35 3L41 15L45 12H64"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function Footer({ spec }: { spec?: StudySpec }) {
  const url = (panel: Panel) => (spec ? pathFor(panel, spec) : "/" + panel);
  return (
    <footer className={s.footer} data-home={!spec}>
      <Separator />
      <div className={s.inner}>
        <div className={s.identity}>
          <Link className={s.wordmark} href="/">
            <HeartbeatIcon size={38} weight="duotone" />
            US-SEER
          </Link>
          <p>
            County air quality across the United States
            <br />
            2018 to 2022
          </p>
        </div>
        <div className={s.links}>
          <span>Explore</span>
          <Link href={url("map")}>County map</Link>
          <Link href={url("compare")}>County comparison</Link>
          <Link href={url("lab")}>Research lab</Link>
        </div>
        <div className={s.links}>
          <span>Resources</span>
          <Link href={url("sources")}>Methods &amp; data</Link>
          <a href="https://github.com/RushilMahadevu/us-seer">
            GitHub <ArrowUpRightIcon />
          </a>
        </div>
        <button
          className={s.top}
          onClick={() => {
            window.scrollTo({
              top: 0,
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            });
            document
              .querySelector<HTMLElement>(".sitehead .brand, #content header a")
              ?.focus({ preventScroll: true });
          }}
        >
          Back to top <ArrowUpIcon size={16} />
        </button>
      </div>
      <Contours />
      <div className={s.meta}>
        <span>Independent analysis · CDC Tracking · EPA Downscaler</span>
        <span>{spec?.version ?? VERSION}</span>
      </div>
    </footer>
  );
}
