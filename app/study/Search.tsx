import { motion } from "motion/react";
import { useId, useState } from "react";
import { ArrowBendDownLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowBendDownLeft";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";
import { MapPinIcon } from "@phosphor-icons/react/dist/csr/MapPin";
import { XIcon } from "@phosphor-icons/react/dist/csr/X";
import { useData } from "./data";

type City = [string, string, string];
const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[.,]/g, "")
    .trim()
    .replace(/\s+/g, " ");
function matches(q: string, names: Record<string, string>, cities: City[]) {
  if (!q) return [];
  const out = new Map<string, { id: string; label: string; score: number }>();
  function consider(id: string, label: string, score: number) {
    if (names[id] && (out.get(id)?.score ?? 10) > score)
      out.set(id, { id, label, score });
  }
  for (const [id, name] of Object.entries(names)) {
    const n = clean(name);
    if (id.startsWith(q) || n.startsWith(q)) consider(id, name, 1);
    else if (n.includes(q)) consider(id, name, 4);
  }
  if (q.length > 1)
    for (const [city, st, id] of cities) {
      const n = clean(city);
      const detailed = n + " " + st.toLowerCase();
      if (
        detailed.startsWith(q) ||
        (n + " " + clean(names[id]?.split(", ").at(-1) ?? "")).startsWith(q)
      ) {
        consider(
          id,
          city + ", " + st + " · " + names[id],
          detailed === q || n === q ? 0 : 3,
        );
      }
    }
  return Array.from(out.values())
    .sort((a, b) => a.score - b.score || a.label.localeCompare(b.label))
    .slice(0, 10);
}

export default function Search({
  names,
  choose,
  label,
  placeholder,
}: {
  names: Record<string, string>;
  choose: (id: string) => void;
  label: string;
  placeholder: string;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const { data, error } = useData<City[]>(
    open ? "/data/cities.json" : undefined,
  );
  const results = open ? matches(clean(query), names, data ?? []) : [];
  const id = useId();
  function select(key: string) {
    setQuery("");
    setOpen(false);
    choose(key);
  }
  return (
    <div
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <MagnifyingGlassIcon size={17} aria-hidden />
      <input
        type="text"
        role="combobox"
        autoComplete="off"
        aria-expanded={open && !!query}
        aria-controls={id}
        aria-activedescendant={results[active] ? id + active : undefined}
        aria-label={label}
        placeholder={placeholder}
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setOpen(true);
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            setQuery("");
          }
          if (!results.length) return;
          if (e.key === "Enter" && results[active]) select(results[active].id);
          if (["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            const next =
              (active + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
              results.length;
            setActive(next);
            document
              .getElementById(id + next)
              ?.scrollIntoView({ block: "nearest" });
          }
        }}
      />
      {query && (
        <button
          aria-label="Clear search"
          onClick={() => {
            setQuery("");
            setOpen(false);
          }}
        >
          <XIcon size={15} />
        </button>
      )}
      {open && !!query && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15 }}
          id={id}
          role="listbox"
          aria-label={label}
          className="results"
        >
          {results.map((item, i) => (
            <button
              role="option"
              aria-selected={i === active}
              key={item.id}
              id={id + i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(item.id)}
            >
              <MapPinIcon weight="duotone" size={15} />
              <span>
                {item.label.split(" · ")[0]}
                <small>
                  {item.label.includes(" · ")
                    ? item.label.split(" · ")[1] + " · "
                    : ""}
                  FIPS {item.id}
                </small>
              </span>
              {i === active && <ArrowBendDownLeftIcon size={14} />}
            </button>
          ))}
          {!results.length && (
            <p role="status">
              {!data && !error
                ? "Loading cities…"
                : error
                  ? "City list unavailable. Try a county."
                  : "No matching county. Try a five-digit FIPS code."}
            </p>
          )}
        </motion.div>
      )}
    </div>
  );
}
