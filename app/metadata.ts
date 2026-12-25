import type { Metadata } from "next";

export const site = "https://us-seer.vercel.app";

const pages = {
  map: {
    title: "County air quality map",
    description:
      "Explore daily modeled PM₂.₅ across U.S. counties from 2018 to 2022. See how peak days affect annual averages and county rankings.",
  },
  compare: {
    title: "Compare counties",
    description:
      "Compare daily modeled PM₂.₅ in two U.S. counties and see how annual means, median days and peak days differ.",
  },
  lab: {
    title: "Research lab",
    description:
      "Test how the choice of statistic changes county exposure rankings. Explore sensitivity checks and reproduce the 2018–2022 PM₂.₅ study.",
  },
  sources: {
    title: "Data sources and methods",
    description:
      "Trace US-SEER’s county air quality estimates to their sources. Download data, methods and code to reproduce the PM₂.₅ analysis.",
  },
};

export function pageMetadata(page: keyof typeof pages): Metadata {
  const title = pages[page].title + " · US-SEER";
  const { description } = pages[page];
  const image = {
    url: `/social/${page}.png`,
    width: 1200,
    height: 630,
    alt: `US-SEER · ${pages[page].title}. Map of 2020 annual mean modeled PM₂.₅ by U.S. county.`,
  };
  return {
    title,
    description,
    alternates: { canonical: "/" + page },
    openGraph: {
      type: "website",
      siteName: "US-SEER",
      url: "/" + page,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
