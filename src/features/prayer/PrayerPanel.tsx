// src/features/prayer/PrayerPanel.tsx
import { PRAYER_ORDER, type PrayerKey } from "../../lib/api";
import { useCity } from "../../app/cityContext";
import { useMinuteOfDay } from "../../hooks/useClock";
import { usePrayerPhase } from "./usePrayerPhase";
import { parseTimeToMinutes } from "./prayerPhase";
import { ClockDisplay } from "./ClockDisplay";
import { GregorianDate, HijriDate } from "./DateCards";
import { PrayerTile, type TileState } from "./PrayerTile";
import { ActiveHighlight } from "./ActiveHighlight";

/**
 * Zustand jeder Kachel: vor dem laufenden Gebet "past" (grau), danach
 * "upcoming" (weiß).
 *
 * Sonderfall Yatsı nach Mitternacht: der neue Kalendertag hat begonnen, İmsak
 * bis Akşam liegen dann noch vor uns und sind nicht vergangen.
 */
function tileState(
    key: PrayerKey,
    current: PrayerKey | null,
    minuteOfDay: number,
    fajrTime: string
): TileState {
    if (!current) return "upcoming";
    if (key === current) return "active";

    if (current === "isha") {
        const fajr = parseTimeToMinutes(fajrTime);
        if (fajr !== null && minuteOfDay < fajr) return "upcoming";
    }

    return PRAYER_ORDER.indexOf(key) < PRAYER_ORDER.indexOf(current) ? "past" : "upcoming";
}

/**
 * Orchestriert die Mitte der Anzeige.
 *
 * Hier hängt die einzige Minuten-Subscription der App: die Gebetsphase wird
 * genau einmal pro Minute berechnet und als Primitive nach unten gereicht.
 *
 * Die Sekundenanzeige hängt bewusst NICHT hier, sondern in <ClockDisplay />,
 * damit der 1-Hz-Takt diesen Baum nicht mitzieht.
 */
export function PrayerPanel() {
    const { prayerTimes, hijriDate, source } = useCity();

    const minuteOfDay = useMinuteOfDay();
    const phase = usePrayerPhase(minuteOfDay, prayerTimes);
    const activeIndex = phase.currentPrayer ? PRAYER_ORDER.indexOf(phase.currentPrayer) : -1;

    return (
        <div className="flex w-full select-none flex-col items-stretch text-white">
            {/* 1. Datum / Uhr / Hidschri-Datum */}
            <div className="grid w-full grid-cols-[1fr_auto_1fr] items-start">
                <div className="pt-24">
                    <GregorianDate stale={source === "cache"} />
                </div>
                <ClockDisplay />
                <div className="flex justify-end pt-24">
                    <HijriDate hijriDate={hijriDate} />
                </div>
            </div>

            {/* 2. Gebetszeit-Kacheln (inkl. Countdown über der aktiven) */}
            <div className="relative mt-6 flex w-full flex-row items-start gap-12">
                {prayerTimes && activeIndex >= 0 && (
                    <ActiveHighlight index={activeIndex} endingSoon={phase.endingSoon} />
                )}
                {!prayerTimes ? (
                    <div className="text-6xl text-muted">Lade Gebetszeiten…</div>
                ) : (
                    PRAYER_ORDER.map((key) => {
                        const state = tileState(key, phase.currentPrayer, minuteOfDay, prayerTimes.times.fajr);
                        const active = state === "active";
                        return (
                            <PrayerTile
                                key={key}
                                prayerKey={key}
                                time={prayerTimes.times[key]}
                                state={state}
                                endingSoon={active && phase.endingSoon}
                                minutesUntilNext={active ? phase.minutesUntilNext : undefined}
                                progressPercentage={active ? phase.progressPercentage : undefined}
                            />
                        );
                    })
                )}
            </div>
        </div>
    );
}
