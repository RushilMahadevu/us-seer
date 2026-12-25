import Link from "next/link";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { CheckIcon } from "@phosphor-icons/react/dist/csr/Check";
import { CompassIcon } from "@phosphor-icons/react/dist/csr/Compass";
import { DatabaseIcon } from "@phosphor-icons/react/dist/csr/Database";
import { DotsThreeIcon } from "@phosphor-icons/react/dist/csr/DotsThree";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { HeartbeatIcon } from "@phosphor-icons/react/dist/csr/Heartbeat";
import { ListIcon } from "@phosphor-icons/react/dist/csr/List";
import { MapTrifoldIcon } from "@phosphor-icons/react/dist/csr/MapTrifold";
import { MoonIcon } from "@phosphor-icons/react/dist/csr/Moon";
import { PlayCircleIcon } from "@phosphor-icons/react/dist/csr/PlayCircle";
import { ScalesIcon } from "@phosphor-icons/react/dist/csr/Scales";
import { ShareNetworkIcon } from "@phosphor-icons/react/dist/csr/ShareNetwork";
import { SidebarIcon } from "@phosphor-icons/react/dist/csr/Sidebar";
import { SidebarSimpleIcon } from "@phosphor-icons/react/dist/csr/SidebarSimple";
import { StethoscopeIcon } from "@phosphor-icons/react/dist/csr/Stethoscope";
import { SunIcon } from "@phosphor-icons/react/dist/csr/Sun";
import { TextAaIcon } from "@phosphor-icons/react/dist/csr/TextAa";
import { XIcon } from "@phosphor-icons/react/dist/csr/X";
import { AnimatedBackground } from "../motion-primitives/animated-background";
import { AnimatedGroup } from "../motion-primitives/animated-group";
import { TransitionPanel } from "../motion-primitives/transition-panel";

import { pathFor, defaults, type StudySpec, type Panel } from "./core";

const links = [
  ["map", "Map", MapTrifoldIcon],
  ["compare", "Compare", ScalesIcon],
  ["lab", "Lab", StethoscopeIcon],
  ["sources", "Sources", DatabaseIcon],
] as const;

export function Popover({
  label,
  trigger,
  children,
  className = "",
}: {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [open, set] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if ((e.target as Element).closest?.(".choice-menu")) return;
      if (!box.current?.contains(e.target as Node)) set(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  return (
    <div
      ref={box}
      className={"popover " + className}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          set(false);
          box.current?.querySelector("button")?.focus();
        }
      }}
    >
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        {trigger}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="flyout"
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => {
              if ((e.target as Element).closest("a, [data-close]")) set(false);
            }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Tour({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, set] = useState(0);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const steps = [
    [
      "Explore the map",
      "Search for a city, county or FIPS code. Change the map layer to see how the same place compares by annual mean, median day or health measures.",
    ],
    [
      "Compare two counties",
      "Start with Washoe and Clark in Nevada. Select Median day and watch their order reverse. Click a calendar day to inspect both counties on the same date.",
    ],
    [
      "Check the evidence",
      "Use Lab to change the ranking cutoff and check monitor coverage. Download a comparison ZIP to reproduce your result, or find the full study in Sources.",
    ],
  ];
  return (
    <dialog
      className="tour-dialog surface"
      aria-label="US-SEER tour"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="lineup">
          <div className="eyebrow">
            <CompassIcon weight="duotone" size={16} />
            US-SEER tour
          </div>
          <button onClick={close} aria-label="Close tour">
            <XIcon size={17} />
          </button>
        </div>
        {step === 3 ? (
          <video controls autoPlay muted playsInline src="/walkthrough.mp4">
            <track
              default
              kind="captions"
              src="/walkthrough.vtt"
              srcLang="en"
              label="English"
            />
          </video>
        ) : (
          <TransitionPanel
            activeIndex={step}
            variants={{
              enter: { opacity: 0, x: 8 },
              center: { opacity: 1, x: 0 },
              exit: { opacity: 0, x: -8 },
            }}
            transition={{ duration: 0.18 }}
          >
            {steps.map(([title, text]) => (
              <div className="tour-step" key={title}>
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            ))}
          </TransitionPanel>
        )}
        <div className="lineup">
          {step === 3 ? (
            <button className="action" onClick={() => set(0)}>
              Back to guide
            </button>
          ) : (
            <button className="watch" onClick={() => set(3)}>
              <PlayCircleIcon weight="duotone" size={16} /> Watch 60s tour
            </button>
          )}
          {step < 2 ? (
            <button className="primary" onClick={() => set(step + 1)}>
              Next <ArrowRightIcon size={14} />
            </button>
          ) : (
            <Link
              className="primary"
              onClick={close}
              href={pathFor("compare", defaults)}
            >
              Explore Nevada <ArrowRightIcon size={14} />
            </Link>
          )}
        </div>
      </div>
    </dialog>
  );
}

export default function Header({
  spec,
  panel,
  share,
  theme,
  notice,
  collapsed,
  toggle,
  simple,
  simplify,
}: {
  spec: StudySpec;
  panel: Panel;
  share: () => void;
  theme: () => void;
  notice: string;
  collapsed: boolean;
  toggle: () => void;
  simple: boolean;
  simplify: () => void;
}) {
  const [tour, setTour] = useState(false);
  const [highlight, setHighlight] = useState<Panel | null>(null);
  const menu = (
    <AnimatedGroup
      className="menu-list"
      variants={{
        container: { visible: { transition: { staggerChildren: 0.025 } } },
        item: {
          hidden: { opacity: 0, y: -3 },
          visible: { opacity: 1, y: 0, transition: { duration: 0.15 } },
        },
      }}
    >
      <button data-close onClick={share}>
        <ShareNetworkIcon />
        Copy link
      </button>
      <Link href={pathFor("compare", defaults)}>
        <ScalesIcon />
        Explore the Nevada study
      </Link>
      <Link
        href={
          panel === "sources"
            ? "#downloads"
            : pathFor("sources", spec) + "#downloads"
        }
        onClick={(e) => {
          if (panel === "sources" && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
            e.preventDefault();
            window.location.hash = "downloads";
            window.scrollTo(0, 0);
          }
        }}
      >
        <DownloadSimpleIcon />
        Downloads
      </Link>
      <button aria-pressed={simple} data-close onClick={simplify}>
        <TextAaIcon />
        {simple ? "Standard explanations" : "Simplify explanations"}
      </button>
    </AnimatedGroup>
  );
  return (
    <>
      <header className="sitehead">
        <Link className="brand" href="/map" aria-label="US-SEER home">
          <span>
            <HeartbeatIcon weight="duotone" size={18} />
          </span>
          US-SEER
        </Link>
        <nav
          aria-label="Research views"
          className="segments"
          onMouseLeave={() => setHighlight(null)}
          onBlur={() => setHighlight(null)}
        >
          <AnimatedBackground value={highlight ?? panel}>
            {links.map(([key, label, Icon]) => (
              <Link
                key={key}
                data-id={key}
                onMouseEnter={() => setHighlight(key)}
                onFocus={() => setHighlight(key)}
                prefetch={false}
                href={pathFor(key, spec)}
                aria-current={panel === key ? "page" : undefined}
              >
                <Icon
                  size={15}
                  weight={panel === key ? "duotone" : "regular"}
                />
                {label}
              </Link>
            ))}
          </AnimatedBackground>
        </nav>
        <div className="utilities">
          <button className="tour" onClick={() => setTour(true)}>
            <CompassIcon weight="duotone" size={14} />
            Tour
          </button>
          <Popover
            label="More actions"
            className="settings"
            trigger={
              <>
                <DotsThreeIcon size={18} weight="bold" />
              </>
            }
          >
            {menu}
          </Popover>
          {panel === "map" && (
            <button
              className="panel-toggle"
              aria-label={collapsed ? "Show county panel" : "Hide county panel"}
              title="Toggle county panel (⌘/Ctrl + backslash)"
              onClick={toggle}
            >
              {collapsed ? (
                <SidebarSimpleIcon size={17} mirrored />
              ) : (
                <SidebarIcon size={17} mirrored weight="duotone" />
              )}
            </button>
          )}
          <button
            className="theme"
            onClick={theme}
            aria-label="Toggle color theme"
          >
            <SunIcon weight="duotone" size={16} />
            <MoonIcon weight="duotone" size={16} />
          </button>
          <Popover
            label="Navigation"
            className="mobile-menu"
            trigger={<ListIcon size={16} />}
          >
            <div className="menu-list">
              {links.map(([key, label, Icon]) => (
                <Link
                  key={key}
                  href={pathFor(key, spec)}
                  aria-current={panel === key ? "page" : undefined}
                >
                  <Icon weight={panel === key ? "duotone" : "regular"} />
                  {label}
                </Link>
              ))}
              <button data-close onClick={() => setTour(true)}>
                <CompassIcon weight="duotone" />
                Tour
              </button>
            </div>
            {menu}
          </Popover>
        </div>
      </header>
      {tour && <Tour close={() => setTour(false)} />}
      <div aria-live="polite" className="toast">
        {notice && (
          <>
            <CheckIcon size={15} />
            {notice}
          </>
        )}
      </div>
    </>
  );
}
