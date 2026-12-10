// src/features/footerTicker/FooterTicker.tsx
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useCity } from "../../app/cityContext";
import { planTicker } from "./tickerTiming";

/**
 * Ayet / Hadis / Dua im Wechsel (Titel oben, Text zentriert darunter).
 *
 * Jeder Inhalt steht eine feste Anzeigedauer (siehe planTicker). Passt der
 * Text nicht, scrollt er in Schleife: oben stehen, nach unten fahren, unten
 * stehen, zurueck an den Anfang – bis die Anzeigedauer um ist. Danach wird
 * weitergeschaltet, auch wenn ein Durchlauf gerade laeuft.
 *
 * Wechsel-Animation (CSS, siehe index.css "Ticker-Wechsel"):
 * - raus: Titel gleitet nach oben aus seiner Maske, Text loest sich unscharf auf;
 * - rein: Titel steigt aus der Maske auf, goldene Linie zieht von der Mitte auf,
 *   der Text erscheint Wort fuer Wort aus der Unschaerfe.
 */

/** Dauer der Ausblend-Animation; erst danach wird der Inhalt getauscht. */
const EXIT_MS = 650;
/** Versatz pro Wort beim Einblenden … */
const WORD_STAGGER_MS = 45;
/** … gedeckelt, damit lange Texte nicht ewig "eintropfen". */
const MAX_WORD_DELAY_MS = 1400;
/** Wartezeit, bis die Woerter nach dem Titel starten. */
const WORDS_START_MS = 250;

function wordDelay(index: number): CSSProperties {
    const ms = WORDS_START_MS + Math.min(index * WORD_STAGGER_MS, MAX_WORD_DELAY_MS);
    return { "--word-delay": `${ms}ms` } as CSSProperties;
}

export function FooterTicker() {
    const { dailyContent } = useCity();
    const items = useMemo(() => dailyContent?.items ?? [], [dailyContent]);

    // Laeuft frei hoch, der Index wird erst beim Lesen umgebrochen. Dadurch
    // braucht das Weiterschalten die Anzahl der Inhalte nicht zu kennen.
    const [cycle, setCycle] = useState(0);
    const activeItem = items.length > 0 ? items[cycle % items.length] : null;

    // Erst ausblenden, dann tauschen. Der Wechsel selbst bleibt ein reines
    // Hochzaehlen von cycle – die Animation sitzt davor.
    const [leaving, setLeaving] = useState(false);
    const exitTimer = useRef<number | undefined>(undefined);
    const advance = useCallback(() => {
        setLeaving(true);
        exitTimer.current = window.setTimeout(() => {
            setLeaving(false);
            setCycle((c) => c + 1);
        }, EXIT_MS);
    }, []);
    useEffect(() => () => clearTimeout(exitTimer.current), []);

    const words = useMemo(() => (activeItem ? activeItem.text.split(/\s+/).filter(Boolean) : []), [activeItem]);

    const viewportRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);

    // useLayoutEffect: gemessen und ausgerichtet wird vor dem ersten Paint,
    // sonst blitzt ein falsch positionierter Text auf.
    useLayoutEffect(() => {
        const viewport = viewportRef.current;
        const content = contentRef.current;
        if (!viewport || !content || !activeItem) return;

        let disposed = false;
        let advanced = false;
        let advanceTimer: number | undefined;
        let loopTimer: number | undefined;
        let appliedDistance = -1;
        let timing: ReturnType<typeof planTicker> | null = null;

        const clearTimers = () => {
            if (advanceTimer !== undefined) clearTimeout(advanceTimer);
            if (loopTimer !== undefined) clearTimeout(loopTimer);
            advanceTimer = undefined;
            loopTimer = undefined;
        };

        /** Genau einmal pro Inhalt weiterschalten. */
        const advanceOnce = () => {
            if (disposed || advanced) return;
            advanced = true;
            advance();
        };

        const stopScrolling = () => {
            content.classList.remove("marquee-running");
            content.style.removeProperty("--scroll-distance");
            content.style.removeProperty("animation-delay");
            content.style.removeProperty("animation-duration");
        };

        /** Deterministischer (Neu-)Start: Klasse ab, Reflow erzwingen, Klasse dran. */
        const startPass = () => {
            content.classList.remove("marquee-running");
            void content.offsetHeight;
            content.classList.add("marquee-running");
        };

        const apply = () => {
            if (disposed) return;

            // offsetHeight/clientHeight sind Layout-Werte in CSS-Pixeln.
            // getBoundingClientRect() waere hier falsch: die Buehne ist per
            // transform: scale() verkleinert, die Rechteckmasse kaemen also um
            // den Skalierungsfaktor zu klein zurueck - die Animation wuerde nur
            // einen Bruchteil der noetigen Strecke fahren.
            //
            // Gemessen wird ausschliesslich der Textblock: der Atemraum sitzt am
            // Viewport und wird hier abgezogen. Sonst zaehlt Leerraum als Inhalt,
            // der aufgedeckt werden muss.
            const cs = getComputedStyle(viewport);
            const padding = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
            const usable = Math.max(0, viewport.clientHeight - padding);
            // offsetHeight statt scrollHeight: scrollHeight zaehlt verschobene
            // Kinder mit. Die Woerter starten ihre Einblend-Animation 0.45em
            // tiefer – gemessen im ersten Frame liess das einen passenden
            // Zweizeiler "ueberlaufen" und scrollen. Der Inhalt ist ein
            // Flex-Item mit flex-shrink: 0, offsetHeight ist also seine
            // volle natuerliche Hoehe, unabhaengig von transform/filter.
            const hidden = Math.max(0, content.offsetHeight - usable);

            // Ohne diese Schranke startet jeder ResizeObserver-Aufschlag die
            // Animation neu und der Text ruckt zurueck an den Anfang.
            if (hidden === appliedDistance) return;
            appliedDistance = hidden;
            clearTimers();

            const plan = planTicker(hidden);
            timing = plan;

            // Die Anzeigedauer laeuft unabhaengig von der Scroll-Schleife.
            advanceTimer = window.setTimeout(advanceOnce, plan.totalMs);

            if (!plan.scrolls) {
                viewport.dataset.overflow = "false";
                stopScrolling();
                return;
            }

            viewport.dataset.overflow = "true";

            content.style.setProperty("--scroll-distance", plan.distancePx + "px");
            content.style.animationDelay = Math.round(plan.holdTopMs) + "ms";
            content.style.animationDuration = Math.round(plan.travelMs) + "ms";
            startPass();
        };

        const onAnimationEnd = (event: AnimationEvent) => {
            if (event.target !== content) return;

            // Unten angekommen: kurz stehen lassen, dann von vorne. Der Neustart
            // setzt den Text sofort an den Anfang, die animation-delay haelt ihn
            // dort fuer die Lesepause oben.
            if (loopTimer !== undefined) clearTimeout(loopTimer);
            loopTimer = window.setTimeout(() => {
                loopTimer = undefined;
                if (!disposed && !advanced) startPass();
            }, timing?.holdBottomMs ?? 0);
        };
        content.addEventListener("animationend", onAnimationEnd);

        const observer = new ResizeObserver(apply);
        observer.observe(viewport);
        observer.observe(content);

        apply();
        // Schriften koennen nach dem ersten Layout noch die Zeilenumbrueche und
        // damit die Hoehe veraendern.
        document.fonts?.ready.then(apply).catch(() => {});

        return () => {
            disposed = true;
            clearTimers();
            observer.disconnect();
            content.removeEventListener("animationend", onAnimationEnd);
            stopScrolling();
        };
    }, [cycle, activeItem, advance]);

    return (
        <footer
            // data-leaving steuert die Ausblend-Animation per CSS. Bewusst nicht
            // ueber className am Inhalt: dort setzt das Marquee seine Klasse
            // selbst, ein React-Render wuerde sie ueberschreiben.
            data-leaving={leaving ? "true" : "false"}
            className="ticker flex h-full w-full flex-col items-center border-t border-hairline pt-12 text-white"
        >
            {!activeItem ? (
                <div className="flex flex-1 items-center text-[4rem] text-muted">Lade islamische Inhalte...</div>
            ) : (
                <>
                    {/* Maske: der Titel steigt von unten herein und verlaesst sie nach
                        oben. pb/-mb lassen Platz fuer Unterlaengen (ş, ğ). Die Linie
                        liegt absolut, damit sie dem Text keine Hoehe wegnimmt. */}
                    <div className="relative flex-shrink-0">
                        <div className="-mb-4 overflow-hidden pb-4">
                            <div key={cycle} className="ticker-title text-[5.25rem] font-bold leading-none text-gold">
                                {activeItem.title}
                            </div>
                        </div>
                        <div
                            key={`rule-${cycle}`}
                            aria-hidden="true"
                            className="ticker-rule absolute left-1/2 top-full mt-[2.25rem] h-[4px] w-[14rem] -translate-x-1/2 rounded-full bg-gold"
                        />
                    </div>

                    {/* Ausrichtung und Ueberlauf regelt .marquee-viewport in der CSS -
                        bewusst nicht per Tailwind, damit justify-content nicht an
                        zwei Stellen gesetzt wird. */}
                    <div ref={viewportRef} className="marquee-viewport mt-8 min-h-0 w-full flex-1">
                        <div
                            // Neuer Knoten pro Durchlauf: garantiert einen sauberen
                            // Start ohne Rest-Transform der vorigen Animation.
                            key={cycle}
                            ref={contentRef}
                            className="marquee-content flex w-full max-w-full flex-col items-center gap-y-6 px-24 text-center"
                        >
                            {/* Kein dekorativer Aussenabstand: der Atemraum sitzt
                                als padding am Viewport, sonst zaehlt er als Inhalt,
                                der aufgedeckt werden muss. */}
                            <div className="ticker-body flex flex-col items-center gap-y-6">
                                <div
                                    className="text-[6.25rem] font-semibold leading-[1.25] text-white"
                                    aria-label={activeItem.text}
                                >
                                    {words.map((word, i) => (
                                        <Fragment key={i}>
                                            <span className="ticker-word" style={wordDelay(i)} aria-hidden="true">
                                                {word}
                                            </span>{" "}
                                        </Fragment>
                                    ))}
                                </div>

                                {activeItem.source ? (
                                    <div
                                        className="ticker-source text-[3.5rem] leading-[1.2] text-muted"
                                        style={wordDelay(words.length + 4)}
                                    >
                                        {activeItem.source}
                                    </div>
                                ) : null}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </footer>
    );
}
