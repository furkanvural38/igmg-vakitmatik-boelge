// src/features/prayer/ActiveHighlight.tsx
import { memo, useLayoutEffect, useRef } from "react";

/** Abstand zwischen den Kacheln – muss zum gap der Kachelreihe passen (gap-12). */
const TILE_GAP_REM = 3;

/** Höhe des Countdown-Slots über jeder Kachel (siehe PrayerTile). */
const COUNTDOWN_SLOT_REM = 12;

const MOVE_MS = 1200;

function positionFor(index: number): string {
    return `translateX(calc(${index} * (100% + ${TILE_GAP_REM}rem)))`;
}

/**
 * Die farbige Fläche hinter der aktiven Kachel.
 *
 * Statt dass jede Kachel ihren eigenen Hintergrund ein- und ausblendet, gibt
 * es genau eine Fläche, die von Kachel zu Kachel wandert ("shared element",
 * wie layoutId in Framer Motion). Unterwegs wird sie gestaucht und gedehnt
 * wie ein Tropfen (Squash & Stretch) und landet auf der neuen Kachel.
 *
 * Rot ist eine eigene Ebene, die von unten in die Fläche steigt (clip-path),
 * beim Umschalten eine Schockwelle auslöst und danach ruhig pulsiert – alles
 * in index.css unter "Aktive Kachel".
 *
 * Bewegt wird ausschließlich transform: kein Layout, kein Repaint der Kacheln.
 */
export const ActiveHighlight = memo(function ActiveHighlight({
    index,
    endingSoon,
}: {
    index: number;
    endingSoon: boolean;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const previous = useRef<number | null>(null);

    useLayoutEffect(() => {
        const el = ref.current;
        const from = previous.current;
        previous.current = index;

        // Erster Render (Seite geladen) oder kein Wechsel: einfach dastehen.
        if (!el || from === null || from === index || typeof el.animate !== "function") return;
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

        const midway = (from + index) / 2;
        el.animate(
            [
                { transform: positionFor(from) },
                // Abheben: kurz zusammenziehen
                { transform: `${positionFor(from)} scale(0.92, 1.04)`, offset: 0.12 },
                // Flug: in die Breite gezogen, flach
                { transform: `${positionFor(midway)} scale(1.22, 0.82)`, offset: 0.5 },
                // Landung: leicht überschwingen
                { transform: `${positionFor(index)} scale(0.94, 1.06)`, offset: 0.86 },
                { transform: positionFor(index) },
            ],
            { duration: MOVE_MS, easing: "cubic-bezier(0.65, 0, 0.35, 1)" }
        );
    }, [index]);

    return (
        <div
            ref={ref}
            aria-hidden="true"
            className="active-highlight"
            data-warning={endingSoon ? "true" : "false"}
            style={{
                top: `${COUNTDOWN_SLOT_REM}rem`,
                width: `calc((100% - ${5 * TILE_GAP_REM}rem) / 6)`,
                transform: positionFor(index),
            }}
        >
            <div className="active-highlight__red" />
            {/* Neu gemountet bei jedem Umschalten auf Rot -> Schockwelle läuft genau einmal. */}
            {endingSoon && <div className="active-highlight__shock" />}
        </div>
    );
});
