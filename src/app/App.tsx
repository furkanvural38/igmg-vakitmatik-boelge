// src/app/App.tsx
import { AppShell } from "./AppShell";
import { useCity } from "./cityContext";
import { StatusScreen } from "./StatusScreen";
import { PrayerPanel } from "../features/prayer/PrayerPanel";
import { FooterTicker } from "../features/footerTicker/FooterTicker";
import { TopHeader } from "../features/header/TopHeader";

export default function App() {
    const { isValidCity, cityKey, loading, error } = useCity();

    if (!isValidCity) {
        return (
            <AppShell>
                <StatusScreen
                    tone="error"
                    title="Unbekannte Stadt"
                    detail={cityKey ? `"${cityKey}" ist nicht konfiguriert.` : undefined}
                />
            </AppShell>
        );
    }

    if (loading) {
        return (
            <AppShell>
                <StatusScreen tone="warning" title="Lädt…" />
            </AppShell>
        );
    }

    if (error) {
        return (
            <AppShell>
                <StatusScreen tone="error" title="Fehler beim Laden" detail={error} />
            </AppShell>
        );
    }

    return (
        <AppShell>
            {/* Feste Bühne 3840×2160: Kopf, Uhr + Kacheln, Tagesinhalt. Nur der
                Tagesinhalt wächst – Uhr und Kacheln behalten ihre Größe. */}
            <div className="flex h-full w-full flex-col bg-black px-32 pb-16 pt-24 text-white">
                <TopHeader />

                <main className="mt-16 flex-shrink-0">
                    <PrayerPanel />
                </main>

                <div className="mt-12 min-h-0 flex-1">
                    <FooterTicker />
                </div>
            </div>
        </AppShell>
    );
}
