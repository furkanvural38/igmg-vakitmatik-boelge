// src/features/prayer/ClockDisplay.tsx
import { memo } from "react";
import { useSecondTick } from "../../hooks/useClock";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Die einzige Komponente der App, die im Sekundentakt rendert.
 *
 * Sie nimmt keine Props und abonniert die Uhr selbst — dadurch bleibt der
 * 1-Hz-Takt auf diese Textknoten beschränkt, statt den Panel-Baum mitzuziehen.
 *
 * Die Sekunden stehen hochgestellt und absolut neben der Uhrzeit: so bleibt
 * HH:mm exakt mittig auf der Bühne.
 */
export const ClockDisplay = memo(function ClockDisplay() {
    const secondTick = useSecondTick();
    const now = new Date(secondTick * 1000);

    const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const ss = pad(now.getSeconds());

    return (
        <div
            className="relative font-bold leading-none tracking-tight text-white tabular"
            role="timer"
            aria-label={`Uhrzeit ${hhmm}`}
        >
            <div className="text-clock">{hhmm}</div>
            <div className="absolute left-full top-[1.5rem] ml-10 text-seconds text-muted">{ss}</div>
        </div>
    );
});
