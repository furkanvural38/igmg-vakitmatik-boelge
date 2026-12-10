// src/features/header/TopHeader.tsx
import { useCity } from "../../app/cityContext";
import type { LogoKey } from "../../lib/cities";
import { WeatherBadge } from "../weather/WeatherCard";

import IGMGLogo from "../../assets/ressources/igmg-logo.png";
import AhlemLogo from "../../assets/ressources/ahlem-logo.png";

const LOGOS: Record<LogoKey, string> = {
    default: IGMGLogo,
    igmg: IGMGLogo,
    ahlem: AhlemLogo,
};

/**
 * Kopfzeile: Logo | Moscheename links, Wetter rechts.
 *
 * Liegt im normalen Fluss (nicht mehr fixed): die Höhe des Inhalts darunter
 * muss damit nicht mehr per Hand nachgeführt werden.
 */
export function TopHeader() {
    const { config } = useCity();
    const logoSrc = LOGOS[config?.logoKey ?? "default"];

    return (
        <header className="flex w-full items-center justify-between gap-16">
            <div className="flex min-w-0 items-center gap-14">
                <img
                    src={logoSrc}
                    alt={config?.mosqueName ?? "IGMG"}
                    className="h-[7.5rem] flex-shrink-0 object-contain"
                />

                <div className="h-[7rem] w-[3px] flex-shrink-0 bg-brand" aria-hidden="true" />

                <h1 className="truncate text-[4.75rem] font-semibold leading-[1.1] text-white">
                    {config?.mosqueName ?? "—"}
                </h1>
            </div>

            <WeatherBadge />
        </header>
    );
}
