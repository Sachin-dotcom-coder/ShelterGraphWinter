import { Map as MapLibreMap, NavigationControl } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { apiClient, DEFAULT_API_URL } from "./api/client";
import type { Snapshot } from "./api/client";

const DELHI_CENTER: [number, number] = [77.209, 28.6139];

export default function App() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [apiStatus, setApiStatus] = useState<string>("Connecting to mock API...");

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getState()
      .then((data) => {
        if (!cancelled) {
          setSnapshot(data);
          setApiStatus(
            `Snapshot v${data.snapshotVersion} · ${data.shelters.length} shelters · ${data.requests.length} requests`,
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiStatus(`Mock API offline (${DEFAULT_API_URL}) — map placeholder active`);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    let map: MapLibreMap | null = null;
    try {
      map = new MapLibreMap({
        container: mapContainerRef.current,
        style: {
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution: "© OpenStreetMap contributors",
            },
          },
          layers: [
            {
              id: "osm-tiles",
              type: "raster",
              source: "osm",
            },
          ],
        },
        center: DELHI_CENTER,
        zoom: 11,
      });
      map.addControl(new NavigationControl(), "top-right");
    } catch {
      // Headless environments without WebGL still render the map container placeholder.
    }
    return () => {
      map?.remove();
    };
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-3">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold tracking-tight text-white">ShelterGraph</h1>
          <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
            Delhi Cold-Wave Console (Scaffold)
          </span>
        </div>
        <div className="text-xs text-slate-300" data-testid="api-status">
          {apiStatus}
        </div>
      </header>

      <main className="relative flex-1">
        <div
          ref={mapContainerRef}
          data-testid="map-container"
          className="h-full w-full bg-slate-800"
          aria-label="Delhi shelter operations map"
        />
        <aside className="pointer-events-auto absolute bottom-4 left-4 max-w-sm rounded-lg border border-slate-700 bg-slate-900/90 p-3 text-xs text-slate-200 shadow-lg backdrop-blur">
          <p className="font-medium text-white">TODO(Vishal): Coordinator & Responder UI</p>
          <p className="mt-1 text-slate-300">
            Shelters loaded: {snapshot ? snapshot.shelters.length : 0} · Teams:{" "}
            {snapshot ? snapshot.teams.length : 0}
          </p>
        </aside>
      </main>
    </div>
  );
}
