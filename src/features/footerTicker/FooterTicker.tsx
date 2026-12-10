// src/features/footerTicker/FooterTicker.tsx
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useCity } from "../../app/cityContext";
import { planTicker } from "./tickerTiming";

/**
 * Ayet / Hadis / Dua im Wechsel (Titel oben, Text zentriert darunter).
 *
 * Jeder Inhalt steht eine feste Anzeigedauer (siehe planTicker). Passt der
 * Text nicht, scrollt er in Schleife: oben stehen, nach unten fahren, unten
 * stehen, zurueck an den Anfang – bis die Anzeigedauer um ist. Danach wird
 * weitergeschaltet, auch wenn ein Durchlauf gerade laeuft.
 */
export function FooterTicker() {
    const { dailyContent } = useCity();
    const items = useMemo(() => dailyContent?.items ?? [], [dailyContent]);

    // Laeuft frei hoch, der Index wird erst beim Lesen umgebrochen. Dadurch
    // braucht das Weiterschalten die Anzahl der Inhalte nicht zu kennen.
    const [cycle, setCycle] = useState(0);
    const activeItem = items.length > 0 ? items[cycle % items.length] : null;

    const advance = useCallback(() => setCycle((c) => c + 1), []);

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

            // scrollHeight/clientHeight sind Layout-Werte in CSS-Pixeln.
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
            const hidden = Math.max(0, content.scrollHeight - usable);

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
        <footer className="flex h-full w-full flex-col items-center border-t border-hairline pt-12 text-white">
            {!activeItem ? (
                <div className="flex flex-1 items-center text-[4rem] text-muted">Lade islamische Inhalte...</div>
            ) : (
                <>
                    <div className="flex-shrink-0 text-[5.25rem] font-bold leading-none text-gold">
                        {activeItem.title}
                    </div>

                    {/* Ausrichtung und Ueberlauf regelt .marquee-viewport in der CSS -
                        bewusst nicht per Tailwind, damit justify-content nicht an
                        zwei Stellen gesetzt wird. */}
                    <div ref={viewportRef} className="marquee-viewport mt-12 min-h-0 w-full flex-1">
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
                            <div className="text-[6.25rem] font-semibold leading-[1.25] text-white">
                                {activeItem.text}
                            </div>

                            {activeItem.source ? (
                                <div className="text-[3.5rem] leading-[1.2] text-muted">{activeItem.source}</div>
                            ) : null}
                        </div>
                    </div>
                </>
            )}
        </footer>
    );
}
