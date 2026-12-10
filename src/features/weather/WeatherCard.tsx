// src/features/weather/WeatherCard.tsx
import { memo } from "react";
import { useWeather } from "./weatherContext";

/**
 * Kompakte Wetteranzeige oben rechts: Symbol · Ort · Temperatur.
 *
 * Abonniert den Wetter-Context selbst und hängt an keiner Uhr: rendert nur,
 * wenn neue Wetterdaten eintreffen.
 */
export const WeatherBadge = memo(function WeatherBadge() {
    const { weather } = useWeather();

    const cityName = weather?.name;
    const icon = weather?.weather?.[0]?.icon;
    const description = weather?.weather?.[0]?.description ?? "";
    const temp = weather?.main?.temp;
    const temperature = temp == null ? "—" : `${Math.round(temp)}°C`;

    return (
        <div className="flex flex-shrink-0 items-center gap-6 text-[3.5rem] leading-none text-muted">
            {icon ? (
                <img
                    src={`https://openweathermap.org/img/wn/${icon}@2x.png`}
                    alt={description}
                    className="-my-6 h-36 w-36 object-contain"
                />
            ) : null}
            <span>
                {cityName ?? "—"} · <span className="tabular">{temperature}</span>
            </span>
        </div>
    );
});
