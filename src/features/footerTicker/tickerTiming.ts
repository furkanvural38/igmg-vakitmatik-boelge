// src/features/footerTicker/tickerTiming.ts
//
// Reine Zeitplanung des Fusszeilen-Tickers - kein DOM, keine React.

/** Lesegeschwindigkeit des Marquees in Buehnen-Pixeln pro Sekunde. */
export const SCROLL_SPEED_PX_PER_SEC = 40;

/**
 * Anzeigedauer eines Inhalts. Gilt fuer statische Inhalte genau, fuer
 * scrollende als Mindestdauer (siehe planTicker).
 */
export const STATIC_DURATION_MS = 30_000;

/** Ruhe am Anfang, damit die erste Bildschirmseite gelesen werden kann. */
export const HOLD_TOP_MS = 5_000;

/** Ruhe am Ende, damit die letzten Zeilen zu Ende gelesen werden koennen. */
export const HOLD_BOTTOM_MS = 4_000;

/**
 * Unterhalb dieser Hoehe lohnt kein Scrollen.
 *
 * Die Buehne ist fest 3840x2160, absolute Pixel sind hier also eine belastbare
 * Groesse. Der Wert faengt Rundung und Zeilendurchschuss ab - alles darueber
 * ist echter, verdeckter Text.
 */
export const OVERFLOW_THRESHOLD_PX = 8;

export interface TickerTiming {
    scrolls: boolean;
    /** Strecke, die der Inhalt zurueklegt. */
    distancePx: number;
    /** Verzoegerung vor dem Losfahren (pro Durchlauf). */
    holdTopMs: number;
    /** Reine Fahrtzeit (pro Durchlauf). */
    travelMs: number;
    /** Standzeit am Ende, bevor wieder von vorne begonnen wird (pro Durchlauf). */
    holdBottomMs: number;
    /** Ein vollstaendiger Durchlauf: oben stehen, fahren, unten stehen. */
    cycleMs: number;
    /** Gesamte Anzeigedauer des Inhalts, danach wird weitergeschaltet. */
    totalMs: number;
}

/**
 * Plant Strecke und Dauer aus der verdeckten Hoehe.
 *
 * Ein scrollender Inhalt laeuft in Schleife: oben stehen, nach unten fahren,
 * unten stehen, wieder von vorne – so lange, bis die Anzeigedauer um ist.
 * Laeuft die Zeit mitten in einem Durchlauf ab, wird trotzdem gewechselt.
 *
 * Zwei Zusicherungen:
 * - ein scrollender Inhalt bekommt nie weniger Zeit als ein statischer;
 * - mindestens ein vollstaendiger Durchlauf: ein sehr langer Text wird nie
 *   abgebrochen, bevor er einmal ganz zu sehen war.
 */
export function planTicker(hiddenPx: number): TickerTiming {
    const hidden = Number.isFinite(hiddenPx) ? Math.max(0, hiddenPx) : 0;

    if (hidden <= OVERFLOW_THRESHOLD_PX) {
        return {
            scrolls: false,
            distancePx: 0,
            holdTopMs: 0,
            travelMs: 0,
            holdBottomMs: 0,
            cycleMs: 0,
            totalMs: STATIC_DURATION_MS,
        };
    }

    const travelMs = (hidden / SCROLL_SPEED_PX_PER_SEC) * 1_000;
    const cycleMs = HOLD_TOP_MS + travelMs + HOLD_BOTTOM_MS;

    return {
        scrolls: true,
        distancePx: hidden,
        holdTopMs: HOLD_TOP_MS,
        travelMs,
        holdBottomMs: HOLD_BOTTOM_MS,
        cycleMs,
        totalMs: Math.max(STATIC_DURATION_MS, cycleMs),
    };
}
