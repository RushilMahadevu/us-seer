import Link from "next/link";
import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { CheckIcon } from "@phosphor-icons/react/dist/csr/Check";
import { CompassIcon } from "@phosphor-icons/react/dist/csr/Compass";
import { DotsThreeIcon } from "@phosphor-icons/react/dist/csr/DotsThree";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { HeartbeatIcon } from "@phosphor-icons/react/dist/csr/Heartbeat";
import { MoonIcon } from "@phosphor-icons/react/dist/csr/Moon";
import { ScalesIcon } from "@phosphor-icons/react/dist/csr/Scales";
import { ShareNetworkIcon } from "@phosphor-icons/react/dist/csr/ShareNetwork";
import { SidebarIcon } from "@phosphor-icons/react/dist/csr/Sidebar";
import { SidebarSimpleIcon } from "@phosphor-icons/react/dist/csr/SidebarSimple";
import { SunIcon } from "@phosphor-icons/react/dist/csr/Sun";
import { TextAaIcon } from "@phosphor-icons/react/dist/csr/TextAa";
import { XIcon } from "@phosphor-icons/react/dist/csr/X";
import { AnimatedGroup } from "../motion-primitives/animated-group";
import { TransitionPanel } from "../motion-primitives/transition-panel";

import { pathFor, defaults, type StudySpec, type Panel } from "./core";

const links = [
  ["map", "Map"],
  ["compare", "Compare"],
  ["lab", "Lab"],
  ["sources", "Sources"],
] as const;

// Each route mounts its own header. Keep only the tab names across that boundary
// so the indicator can use the destination header's current responsive layout.
let tabChange: { from: Panel; to: Panel } | undefined;

function ResearchViews({ panel, spec }: { panel: Panel; spec: StudySpec }) {
  const nav = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const change = tabChange;
    tabChange = undefined;
    if (
      change?.to !== panel ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const from = nav.current?.querySelector<HTMLElement>(
      `[data-view="${change.from}"]`,
    );
    const line = nav.current?.querySelector<HTMLElement>(".view-indicator");
    if (!from || !line) return;
    const start = from.getBoundingClientRect();
    const end = line.getBoundingClientRect();
    if (!end.width) return;
    line.animate(
      [
        {
          transform: `translateX(${start.left - end.left}px) scaleX(${start.width / end.width})`,
        },
        { transform: "none" },
      ],
      { duration: 180, easing: "cubic-bezier(.22,1,.36,1)" },
    );
  }, [panel]);
  return (
    <nav ref={nav} aria-label="Research views" className="views">
      {links.map(([key, label]) => (
        <Link
          key={key}
          data-view={key}
          href={pathFor(key, spec)}
          onNavigate={() => {
            if (panel !== key) tabChange = { from: panel, to: key };
          }}
          aria-current={panel === key ? "page" : undefined}
        >
          {label}
          {panel === key && <span className="view-indicator" aria-hidden />}
        </Link>
      ))}
    </nav>
  );
}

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
        <div className="lineup">
          {step > 0 ? (
            <button className="action" onClick={() => set(step - 1)}>
              Back
            </button>
          ) : (
            <small>1 of {steps.length}</small>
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
      <button data-close onClick={() => setTour(true)}>
        <CompassIcon /> Tour
      </button>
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
        <Link className="brand" href="/" aria-label="US-SEER home">
          <HeartbeatIcon weight="duotone" size={30} />
          <span>US-SEER</span>
        </Link>
        <ResearchViews panel={panel} spec={spec} />
        <div className="utilities">
          {panel === "map" && (
            <button
              className="panel-toggle"
              aria-label={collapsed ? "Show county panel" : "Hide county panel"}
              title="Toggle county panel (⌘/Ctrl + backslash)"
              onClick={toggle}
            >
              {collapsed ? (
                <SidebarSimpleIcon size={20} mirrored />
              ) : (
                <SidebarIcon size={20} mirrored weight="duotone" />
              )}
            </button>
          )}
          <button
            className="theme"
            onClick={theme}
            aria-label="Toggle color theme"
            title="Toggle color theme"
          >
            <SunIcon weight="duotone" size={20} />
            <MoonIcon weight="duotone" size={20} />
          </button>
          <Popover
            label="More actions"
            className="settings"
            trigger={<DotsThreeIcon size={22} weight="bold" />}
          >
            {menu}
          </Popover>
          <Popover
            label="Navigation"
            className="mobile-menu"
            trigger={<DotsThreeIcon size={22} weight="bold" />}
          >
            <div className="menu-list">
              <button data-close onClick={theme} className="theme">
                <SunIcon />
                <MoonIcon />
                Toggle color theme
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
