import Footer from "./study/Footer";
import Link from "next/link";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  HeartbeatIcon,
  MapTrifoldIcon,
} from "@phosphor-icons/react/dist/ssr";
import { pageMetadata } from "./metadata";
import readings from "../public/study/daily/06039.json";
import Atlas, { MobileAtlas } from "./Atlas";
import s from "./landing.module.css";

const map = pageMetadata("map");
export const metadata = {
  ...map,
  alternates: { canonical: "/" },
  openGraph: { ...map.openGraph, url: "/" },
};

const days = readings["2020"].county;
const topTen = [...days].sort((a, b) => b - a)[9];

export default function HomePage() {
  return (
    <>
      <main id="content" className={s.home}>
        <header className={s.head}>
          <a href="#content" className={s.logo}>
            <HeartbeatIcon weight="duotone" size={32} />
            US-SEER
          </a>
          <nav aria-label="Research">
            <Link href="/compare">Compare</Link>
            <Link href="/lab">Research lab</Link>
            <Link href="/sources">Sources</Link>
          </nav>
          <Link className={s.open} href="/map">
            Open map <ArrowUpRightIcon size={17} />
          </Link>
        </header>
        <div className={s.story}>
          <Atlas />
          <section className={s.screen}>
            <div className={s.intro}>
              <div className={s.label}>U.S. Air Quality Atlas</div>
              <h1>
                Map your
                <br />
                <span>air quality.</span>
              </h1>
              <p>
                Find your county and see how fine particle pollution changed day
                by day from 2018 to 2022.
              </p>
              <Link href="/map" className={s.cta}>
                <MapTrifoldIcon size={21} />
                Explore the map <ArrowRightIcon size={18} />
              </Link>
            </div>
            <MobileAtlas />
            <div className={s.bottom}>
              <a href="#madera">
                <ArrowDownIcon size={17} />
                Scroll to explore
              </a>
              <div className={s.legend}>
                2020 mean PM₂.₅ <span /> 4 to 11+ µg/m³
              </div>
            </div>
          </section>
          <section id="madera" className={s.screen}>
            <div>
              <div className={s.label}>Madera County, California</div>
              <h2>
                Madera’s air
                <br />
                <span>in 2020</span>
              </h2>
              <p>
                The average PM₂.₅ level was <strong>19.05 µg/m³</strong>. The
                median was <strong>8.98 µg/m³</strong>. Why was the average more
                than twice as high?
              </p>
              <a href="#peaks" className={s.next}>
                See the daily readings <ArrowDownIcon size={18} />
              </a>
            </div>
            <MobileAtlas county />
          </section>
        </div>
        <section id="peaks" className={s.screen}>
          <div>
            <div className={s.label}>Madera County · 2020</div>
            <h2>
              The ten
              <br />
              <span>peak days</span>
            </h2>
            <p>
              Just ten days accounted for <strong>25.5%</strong> of Madera’s
              total modeled PM₂.₅ exposure in 2020. Compare the daily patterns
              in Madera and neighboring Fresno County.
            </p>
            <Link className={s.cta} href="/compare?a=06039&b=06019">
              Compare counties <ArrowRightIcon size={18} />
            </Link>
          </div>
          <figure className={s.graph}>
            <div>
              Daily PM₂.₅ · µg/m³ <span>Top 10 days</span>
            </div>
            <svg
              viewBox="0 0 760 410"
              role="img"
              aria-label="Daily modeled PM₂.₅ in Madera County in 2020 peaked at 351.45 micrograms per cubic meter in September."
            >
              {[0, 100, 200, 300].map((n) => (
                <g key={n}>
                  <text x="0" y={371 - n}>
                    {n}
                  </text>
                  <path stroke="#ffffff26" d={`M40 ${366 - n}h720`} />
                </g>
              ))}
              {days.map((v, i) => (
                <rect
                  key={i}
                  x={40 + i * 1.96}
                  width="1.65"
                  y={366 - v}
                  height={v}
                  fill={v >= topTen ? "#ffc369" : "#b6ada0"}
                />
              ))}
              {["Jan", "Apr", "Jul", "Oct", "Dec"].map((m, i) => (
                <text key={m} x={[40, 219, 397, 577, 720][i]} y="402">
                  {m}
                </text>
              ))}
            </svg>
          </figure>
        </section>
      </main>
      <Footer />
    </>
  );
}
