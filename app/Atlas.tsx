"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import s from "./landing.module.css";

const pins = [
  ["06039", "Madera County, CA", 9.26, 45.46, "19.05"],
  ["17031", "Cook County, IL", 64.56, 36.4, "9.25"],
  ["48201", "Harris County, TX", 52.15, 80.87, "10.24"],
] as const;

export default function Atlas() {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = frame.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function paint() {
      if (!el.offsetHeight) return;
      const progress = Math.min(
        1,
        Math.max(
          0,
          -el.parentElement!.getBoundingClientRect().top / el.offsetHeight,
        ),
      );
      const t = reduced.matches ? 0 : progress * progress * (3 - 2 * progress);
      el.style.setProperty("--zoom", String(1 + 2 * t));
      el.style.setProperty("--pan", t * 30 + "%");
      el.dataset.close = String(progress > 0.9);
      el.dataset.zoomed = String(t > 0.14);
    }
    paint();
    window.addEventListener("scroll", paint, { passive: true });
    window.addEventListener("resize", paint);
    reduced.addEventListener("change", paint);
    return () => {
      window.removeEventListener("scroll", paint);
      window.removeEventListener("resize", paint);
      reduced.removeEventListener("change", paint);
    };
  }, []);
  return (
    <div ref={frame} className={s.frame}>
      <MapArt />
    </div>
  );
}

export function MobileAtlas({ county = false }: { county?: boolean }) {
  return (
    <div className={s.mobileAtlas} data-close={county} data-zoomed={county}>
      <MapArt />
    </div>
  );
}

function MapArt() {
  return (
    <div className={s.world}>
      <Image
        unoptimized
        preload
        src="/atlas.webp"
        alt="Modeled mean PM₂.₅ across the contiguous United States in 2020. Brighter dots indicate higher concentrations."
        width={2880}
        height={1800}
      />
      {pins.map(([id, name, x, y, value]) => (
        <Link
          key={id}
          href={"/map?a=" + id}
          className={s.pin}
          style={{ left: x + "%", top: y + "%" }}
          aria-label={`Open ${name} on the map`}
        >
          <span>
            {name}
            <br />
            {value} µg/m³
          </span>
        </Link>
      ))}
    </div>
  );
}
