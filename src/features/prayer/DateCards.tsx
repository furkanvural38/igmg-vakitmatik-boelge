// src/features/prayer/DateCards.tsx
import { memo } from "react";
import { useDayStamp } from "../../hooks/useClock";
import { StaleNotice } from "./StaleNotice";

const pad = (n: number) => String(n).padStart(2, "0");

/** Bewusst als Tabelle statt Intl: die türkische Locale fehlt auf älteren Kiosk-Browsern. */
const WEEKDAYS_TR = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

/**
 * "25 Cemaziyelevvel 1447" -> { dayMonth: "25 Cemaziyelevvel", year: "1447" }.
 * Fehlt die Jahreszahl am Ende, steht der ganze Text oben.
 */
function splitHijri(value: string | null): { dayMonth: string; year: string } {
    const text = (value ?? "").trim();
    if (!text) return { dayMonth: "--", year: "" };
    const match = /^(.*\S)\s+(\d{3,4})$/.exec(text);
    return match ? { dayMonth: match[1], year: match[2] } : { dayMonth: text, year: "" };
}

/**
 * Gregorianisches Datum (links neben der Uhr).
 *
 * Hängt am Tagesstempel statt an der Sekunde: rendert einmal täglich neu.
 */
export const GregorianDate = memo(function GregorianDate({ stale }: { stale: boolean }) {
    useDayStamp(); // Abo: erzwingt genau einen Re-Render pro Tageswechsel
    const now = new Date();
    const gregorian = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;

    return (
        <div className="relative flex flex-col items-start">
            <div className="text-[6.5rem] font-semibold leading-none text-white tabular">{gregorian}</div>
            <div className="mt-8 text-[3.5rem] leading-none text-muted">{WEEKDAYS_TR[now.getDay()]}</div>

            {/* Absolut positioniert: erscheint und verschwindet ohne Layout-Sprung. */}
            {stale && <StaleNotice />}
        </div>
    );
});

/** Hidschri-Datum (rechts neben der Uhr). Ändert sich nur mit neuen API-Daten. */
export const HijriDate = memo(function HijriDate({ hijriDate }: { hijriDate: string | null }) {
    const { dayMonth, year } = splitHijri(hijriDate);

    return (
        <div className="flex flex-col items-end text-right">
            <div className="text-[6.5rem] font-semibold leading-none text-white">{dayMonth}</div>
            {year ? <div className="mt-8 text-[3.5rem] leading-none text-muted tabular">{year}</div> : null}
        </div>
    );
});
