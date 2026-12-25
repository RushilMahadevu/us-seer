"""Regenerate all publication figures directly from a packaged release."""
import argparse
import json
import os
from pathlib import Path

from study import PUBLIC

os.environ.setdefault("MPLCONFIGDIR", str(Path(__file__).parent / ".cache/matplotlib"))
import matplotlib as mpl
mpl.use("Agg")
from matplotlib import pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.ticker import PercentFormatter

INK, FAINT = "#132f33", "#486264"
PAPER, RULE = "#fdfcf8", "#d8dfd9"
TEAL, GOLD = "#006c68", "#b44a1a"
mpl.rcParams.update({"figure.facecolor": PAPER, "axes.facecolor": PAPER, "text.color": INK,
                     "axes.labelcolor": FAINT, "xtick.color": FAINT, "ytick.color": FAINT,
                     "font.size": 11, "font.family": "DejaVu Sans", "svg.hashsalt": "pm25-v1"})


def page(number, title, deck, note):
    fig = plt.figure(figsize=(11.6, 7))
    label = dict(fontsize=10, weight="bold", family="DejaVu Sans Mono", color=TEAL)
    fig.text(.055, .942, f"US-SEER    /    FIGURE 0{number}", **label)
    fig.text(.945, .942, "PM₂.₅    /    2018–2022", ha="right", **label)
    fig.text(.055, .854, title, fontsize=23, family="DejaVu Serif", weight="bold")
    fig.text(.055, .799, deck, color=FAINT, fontsize=11.5)
    fig.add_artist(Line2D([.055, .945], [.133, .133], color=RULE, lw=1.1, transform=fig.transFigure))
    fig.text(.055, .087, note, fontsize=10.5, color=INK)
    fig.text(.055, .042, "CDC National Environmental Public Health Tracking Network  /  EPA Downscaler     ·     Independent analysis by US-SEER",
             fontsize=9, color=FAINT)
    return fig


def panel(fig, bounds, grid):
    ax = fig.add_axes(bounds)
    ax.spines[:].set_visible(False)
    ax.tick_params(length=0, pad=8)
    ax.set_axisbelow(True)
    ax.grid(axis=grid, color=RULE, lw=.8)
    return ax


def save(fig, folder, name, title):
    for ext in ["png", "svg"]:
        metadata = {"Title": title}
        if ext == "svg":
            metadata["Date"] = None
        fig.savefig(folder / f"{name}.{ext}", dpi=160, metadata=metadata)
    plt.close(fig)


def nevada(data, folder):
    title = "A higher average, a lower median day"
    fig = page(1, title, "Daily modeled PM₂.₅ in Nevada, 2020  (µg/m³). Orange points mark each county’s ten highest days.",
               "The profiles share a scale. A peak alone cannot establish its origin or any person’s exposure.")
    stats = json.loads((data / "summary/2020-county.json").read_text())
    for index, (f, name) in enumerate([("32031", "Washoe County"), ("32003", "Clark County")]):
        y = .66 - .273 * index
        values = json.loads((data / f"daily/{f}.json").read_text())["2020"]["county"]
        peaks = sorted(range(366), key=values.__getitem__, reverse=True)[:10]
        s = stats[f]
        fig.text(.099, y + .051, name, fontsize=13, weight="bold")
        fig.text(.945, y + .051, f"Mean {s['mean']:.2f}     /     Median {s['median']:.2f}     /     Top ten days {s['peak10']:.1f}% of annual sum",
                 ha="right", color=FAINT, fontsize=10.5)
        ax = panel(fig, [.099, y - .168, .846, .193], "y")
        ax.set(xlim=(-1, 366), ylim=(0, 130), yticks=[0, 60, 120])
        ax.plot(range(366), values, lw=1.2, color=TEAL)
        ax.fill_between(range(366), values, color=TEAL, alpha=.085)
        ax.scatter(peaks, [values[i] for i in peaks], color=GOLD, s=25, edgecolor=PAPER, lw=.5, zorder=4)
        if index:
            ax.set_xticks([15, 45, 75, 106, 136, 167, 197, 228, 259, 289, 320, 350],
                          "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split())
        else:
            ax.set_xticks([])
    save(fig, folder, "nevada", title)


def membership(results, folder):
    title = "Who leaves the highest tenth?"
    rows = results["years"]
    fig = page(2, title, "Percentage of counties in the top tenth by annual mean that fell outside it by median daily PM₂.₅.",
               "Each year includes the same 3,059 source counties. The cutoff is a study choice with no regulatory meaning.")
    ax = panel(fig, [.106, .235, .826, .464], "y")
    ax.set(ylim=(0, 49), yticks=[0, 10, 20, 30, 40], xlim=(-.55, 4.55))
    ax.yaxis.set_major_formatter(PercentFormatter(100, decimals=0))
    ax.set_xticks(range(5), [str(r["year"]) for r in rows])
    ax.bar(range(5), [r["pct"] for r in rows], width=.51, color=TEAL, zorder=3)
    for i, r in enumerate(rows):
        ax.text(i, r["pct"] + 1.4, f"{r['pct']:.1f}%", ha="center", weight="bold", fontsize=13)
        ax.text(i, 2.5, f"{r['outside']} / {r['meanGroup']}", color=PAPER, fontsize=10.5, ha="center")
    fig.text(.106, .728, f"Average of five annual percentages     {results['average']:.2f}%", fontsize=12, weight="bold", color=TEAL)
    save(fig, folder, "membership", title)


def sensitivity(results, folder):
    title = "The cutoff matters most"
    fig = page(3, title, "Average percentage leaving the high group when ranking by median daily PM₂.₅ instead of annual mean.",
               "Population weighting changes the daily series and coverage. Every eligible county still receives one vote.")
    lookup = {(s["weight"], s["cohort"], s["cutoff"]): s["average"] for s in results}
    for i, (cohort, label) in enumerate([("fixed", "Same counties each year"), ("annual", "All complete counties each year")]):
        start = .109 + i * .47
        fig.text(start, .698, label, weight="bold", fontsize=12)
        ax = panel(fig, [start, .23, .345, .421], "x")
        ax.set(xlim=(0, 47), ylim=(-.5, 2.5), xticks=[0, 10, 20, 30, 40])
        ax.xaxis.set_major_formatter(PercentFormatter(100, decimals=0))
        ax.set_yticks([2, 1, 0], ["Top 5%", "Top 10%", "Top 20%"])
        for w, color, marker, offset in [("county", TEAL, "o", .147), ("population", GOLD, "D", -.147)]:
            for j, cutoff in enumerate((5, 10, 20)):
                y, x = 2 - j + offset, lookup[w, cohort, cutoff]
                ax.plot([0, x], [y, y], color=color, lw=1.6, alpha=.6)
                ax.scatter([x], [y], marker=marker, color=color, s=44, zorder=3)
                ax.text(x + 1.6, y, f"{x:.2f}%", color=color, va="center", fontsize=10, weight="bold", backgroundcolor=PAPER)
    fig.legend([Line2D([], [], marker=m, color=c, ls="") for m, c in [("o", TEAL), ("D", GOLD)]],
               ["County mean predictions", "Population-weighted predictions"],
               ncol=2, frameon=False, loc="center", bbox_to_anchor=(.47, .75))
    save(fig, folder, "sensitivity", title)


def plot_all(data, output=None):
    folder = output or data / "figures"
    folder.mkdir(parents=True, exist_ok=True)
    release = json.loads((data / "release.json").read_text())
    nevada(data, folder)
    membership(release["primary"], folder)
    sensitivity(release["sensitivities"], folder)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--data", type=Path, default=PUBLIC)
    cli.add_argument("--out", type=Path)
    args = cli.parse_args()
    plot_all(args.data, args.out)
