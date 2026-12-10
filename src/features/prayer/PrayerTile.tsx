// src/features/prayer/PrayerTile.tsx
import { memo } from "react";
import type { PrayerKey } from "../../lib/api";
import { PRAYER_LABELS } from "./prayerLabels";

/** Zustand einer Kachel relativ zur aktuellen Uhrzeit. */
export type TileState = "past" | "active" | "upcoming";

export interface PrayerTileProps {
    prayerKey: PrayerKey;
    /** "HH:mm" */
    time: string;
    state: TileState;
    /** true in den letzten Minuten des laufenden Fensters (siehe WARN_BEFORE_NEXT_MINUTES) */
    endingSoon: boolean;
    /** nur für die aktive Kachel gesetzt: Minuten bis zum nächsten Gebet */
    minutesUntilNext?: number;
    /** nur für die aktive Kachel gesetzt: 0–100 Fortschritt im Fenster */
    progressPercentage?: number;
}

/**
 * Restzeit als Zahl/Einheit-Paare: 30 -> [30 dk], 125 -> [2 sa][5 dk].
 * Zahlen groß, Einheiten klein – passt so auch mit Stunden in eine Spalte.
 */
function remainingParts(minutes: number): Array<{ value: number; unit: string }> {
    const safe = Math.max(0, minutes);
    const h = Math.floor(safe / 60);
    const m = safe % 60;
    if (h === 0) return [{ value: m, unit: "dk" }];
    if (m === 0) return [{ value: h, unit: "sa" }];
    return [
        { value: h, unit: "sa" },
        { value: m, unit: "dk" },
    ];
}

const LABEL_CLASS: Record<TileState, string> = {
    past: "text-muted",
    active: "text-white",
    upcoming: "text-white",
};

/**
 * Eine Gebetsspalte: optional Countdown + Restzeitbalken darüber, darunter
 * Name und Uhrzeit. Der grüne/rote Hintergrund der aktiven Kachel kommt aus
 * ActiveHighlight; hier wird nur der Text eingefärbt.
 *
 * Nimmt ausschließlich Primitive entgegen. Dadurch greift memo() wirklich:
 * die inaktiven Kacheln bekommen minutenübergreifend identische Props und
 * rendern gar nicht neu.
 */
export const PrayerTile = memo(function PrayerTile({
    prayerKey,
    time,
    state,
    endingSoon,
    minutesUntilNext = 0,
    progressPercentage = 0,
}: PrayerTileProps) {
    const active = state === "active";
    // Der Balken stellt die Restzeit dar, nicht den Fortschritt.
    const remainingPercentage = Math.min(100, Math.max(0, 100 - progressPercentage));
    const remaining = remainingParts(minutesUntilNext);
    const textClass = LABEL_CLASS[state];

    return (
        <div className="flex min-w-0 flex-1 flex-col items-stretch">
            {/* Countdown-Slot: feste Höhe in jeder Spalte, damit alle Kacheln
                auf einer Linie stehen, egal welche gerade aktiv ist. */}
            <div className="flex h-[12rem] flex-col justify-end pb-8">
                {active && (
                    <div className="countdown-in">
                        <div className="mb-6 flex items-baseline justify-center gap-4 whitespace-nowrap text-white">
                            {remaining.map((part) => (
                                <span key={part.unit} className="flex items-baseline gap-3">
                                    <span className="text-[7.5rem] font-semibold leading-none tabular">
                                        {part.value}
                                    </span>
                                    <span className="text-[3.5rem] font-semibold leading-none text-muted">
                                        {part.unit}
                                    </span>
                                </span>
                            ))}
                            <span className="text-[3.5rem] font-semibold leading-none text-muted">kalan</span>
                        </div>

                        {/* Graue Bahn ruht, der farbige Balken wird von links her
                            aufgezehrt und bleibt an beiden Enden rund. */}
                        <div
                            className="relative h-5 w-full overflow-hidden rounded-full bg-[#2a2a2a]"
                            role="progressbar"
                            aria-valuenow={remainingPercentage}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`Verbleibende Zeit ${PRAYER_LABELS[prayerKey]}`}
                        >
                            <div
                                className={`absolute inset-y-0 right-0 rounded-full transition-[width,background-color] duration-700 ease-linear ${
                                    endingSoon ? "bg-danger" : "bg-brand"
                                }`}
                                style={{ width: `${remainingPercentage}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Kein eigener Hintergrund: die grüne/rote Fläche wandert als
                ActiveHighlight hinter den Kacheln. */}
            <div
                className={[
                    "relative z-[1] flex h-[26rem] flex-col items-center justify-center text-center",
                    active ? "tile-land" : "",
                ].join(" ")}
            >
                <span className={`text-[5.75rem] font-semibold leading-none ${textClass}`}>
                    {PRAYER_LABELS[prayerKey]}
                </span>
                <span className={`mt-10 text-[11.5rem] font-bold leading-none tabular ${textClass}`}>
                    {time}
                </span>
            </div>
        </div>
    );
});
