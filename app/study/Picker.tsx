"use client";

import * as Select from "@radix-ui/react-select";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react/dist/csr/ArrowsLeftRight";
import { BookOpenIcon } from "@phosphor-icons/react/dist/csr/BookOpen";
import { CalendarDotsIcon } from "@phosphor-icons/react/dist/csr/CalendarDots";
import { CaretDownIcon } from "@phosphor-icons/react/dist/csr/CaretDown";
import { CaretUpIcon } from "@phosphor-icons/react/dist/csr/CaretUp";
import { ChartLineIcon } from "@phosphor-icons/react/dist/csr/ChartLine";
import { CheckIcon } from "@phosphor-icons/react/dist/csr/Check";
import { CigaretteIcon } from "@phosphor-icons/react/dist/csr/Cigarette";
import { HeartbeatIcon } from "@phosphor-icons/react/dist/csr/Heartbeat";
import { HospitalIcon } from "@phosphor-icons/react/dist/csr/Hospital";
import { MountainsIcon } from "@phosphor-icons/react/dist/csr/Mountains";
import { PulseIcon } from "@phosphor-icons/react/dist/csr/Pulse";
import { ShieldIcon } from "@phosphor-icons/react/dist/csr/Shield";
import { StethoscopeIcon } from "@phosphor-icons/react/dist/csr/Stethoscope";
import { UsersIcon } from "@phosphor-icons/react/dist/csr/Users";
import { WindIcon } from "@phosphor-icons/react/dist/csr/Wind";
import { contextLayers, metrics, type Layer, type StudySpec } from "./core";

type Choice<T extends string | number> = {
  value: T;
  label: string;
  description?: string;
  icon?: PhosphorIcon;
  group?: string;
};
type PickerProps<T extends string | number> = {
  label: string;
  value: T;
  options: Choice<T>[];
  onChange: (value: T) => void;
  variant?: "field" | "layer" | "inline";
};

export function Picker<T extends string | number>({
  label,
  value,
  options,
  onChange,
  variant = "field",
}: PickerProps<T>) {
  const selected = options.find((option) => option.value === value);
  const Icon = selected?.icon;
  const sections = Array.from(new Set(options.map((option) => option.group)));
  return (
    <Select.Root
      value={String(value)}
      onValueChange={(next) => {
        const item = options.find((option) => String(option.value) === next);
        if (item) onChange(item.value);
      }}
    >
      <Select.Trigger
        className={"picker picker-" + variant}
        aria-label={label}
        title={label}
      >
        {Icon && <Icon weight="duotone" size={16} />}
        <span className="picker-text">
          {variant !== "layer" && <small>{label}</small>}
          <Select.Value>
            {variant === "layer" &&
            selected?.group === exposure &&
            selected.value !== "shift"
              ? "PM₂.₅ · "
              : ""}
            {selected?.label}
          </Select.Value>
        </span>
        <Select.Icon asChild>
          <CaretDownIcon size={14} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          className={"choice-menu menu-" + variant}
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          align={variant === "layer" ? "end" : "start"}
        >
          <Select.ScrollUpButton className="scroll-arrow">
            <CaretUpIcon size={14} />
          </Select.ScrollUpButton>
          <Select.Viewport className="choice-list">
            {sections.map((group) => (
              <Select.Group key={group ?? label}>
                {group && (
                  <Select.Label className="choice-group">{group}</Select.Label>
                )}
                {options
                  .filter((option) => option.group === group)
                  .map(
                    ({ value: id, icon: Glyph, label: text, description }) => (
                      <Select.Item
                        key={id}
                        value={String(id)}
                        textValue={text}
                        className="choice"
                        aria-label={text}
                      >
                        {Glyph && (
                          <Glyph
                            weight={value === id ? "duotone" : "regular"}
                            size={16}
                          />
                        )}
                        <span className="choice-text">
                          <Select.ItemText>{text}</Select.ItemText>
                          {description && <small>{description}</small>}
                        </span>
                        <Select.ItemIndicator>
                          <CheckIcon size={15} weight="bold" />
                        </Select.ItemIndicator>
                      </Select.Item>
                    ),
                  )}
              </Select.Group>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="scroll-arrow">
            <CaretDownIcon size={14} />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

type Metric = StudySpec["metric"];
const exposure = "Modeled PM₂.₅",
  health = "Health",
  population = "Population & access";
const layers: Choice<Metric | Layer>[] = [
  {
    value: "mean",
    label: "Annual mean",
    icon: WindIcon,
    description: "Average of all daily estimates",
    group: exposure,
  },
  {
    value: "median",
    label: metrics.median,
    icon: CalendarDotsIcon,
    description: "Middle value across the year",
    group: exposure,
  },
  {
    value: "peak",
    label: metrics.peak,
    icon: ChartLineIcon,
    description: "Share of the annual total on peak days",
    group: exposure,
  },
  {
    value: "shift",
    label: metrics.shift,
    icon: ArrowsLeftRightIcon,
    description: "Mean rank minus median rank",
    group: exposure,
  },
  {
    value: "mortalityRate",
    label: contextLayers.mortalityRate,
    icon: HeartbeatIcon,
    group: health,
  },
  {
    value: "asthmaPrev",
    label: contextLayers.asthmaPrev,
    icon: PulseIcon,
    group: health,
  },
  {
    value: "copdPrev",
    label: contextLayers.copdPrev,
    icon: StethoscopeIcon,
    group: health,
  },
  {
    value: "smokingPrev",
    label: contextLayers.smokingPrev,
    icon: CigaretteIcon,
    group: health,
  },
  {
    value: "pctPoverty",
    label: contextLayers.pctPoverty,
    icon: UsersIcon,
    group: population,
  },
  {
    value: "pctUninsured",
    label: contextLayers.pctUninsured,
    icon: ShieldIcon,
    group: population,
  },
  {
    value: "pctNoHS",
    label: contextLayers.pctNoHS,
    icon: BookOpenIcon,
    group: population,
  },
  {
    value: "mdRate",
    label: contextLayers.mdRate,
    icon: HospitalIcon,
    group: population,
  },
  {
    value: "rucc",
    label: contextLayers.rucc,
    icon: MountainsIcon,
    group: population,
  },
];
export function LayerPicker({
  value,
  onChange,
}: Pick<PickerProps<Metric | Layer>, "value" | "onChange">) {
  return (
    <Picker
      variant="layer"
      label="Map layer"
      value={value}
      options={layers}
      onChange={onChange}
    />
  );
}
