"use client";

import { useEffect, useRef, useState } from "react";
import { Crosshair, Loader2, MapPin, Search } from "lucide-react";
import { buildOpenStreetMapEmbedUrl } from "@/lib/checkout-utils";

interface LeafletTileLayerInstance {
  addTo: (map: LeafletMapInstance) => LeafletTileLayerInstance;
  on: (event: string, handler: () => void) => void;
  remove: () => void;
}

interface LeafletMapInstance {
  setView: (
    latlng: [number, number],
    zoom?: number,
    options?: { animate?: boolean }
  ) => void;
  on: (
    event: string,
    handler: (e: { latlng: { lat: number; lng: number } }) => void
  ) => void;
  remove: () => void;
  invalidateSize: () => void;
}

interface LeafletMarkerInstance {
  setLatLng: (latlng: [number, number]) => void;
  getLatLng: () => { lat: number; lng: number };
  on: (event: string, handler: () => void) => void;
}

interface LeafletGlobal {
  map: (el: HTMLElement, options?: Record<string, unknown>) => LeafletMapInstance;
  tileLayer: (
    url: string,
    options?: Record<string, unknown>
  ) => LeafletTileLayerInstance;
  divIcon: (options: Record<string, unknown>) => unknown;
  marker: (
    latlng: [number, number],
    options?: Record<string, unknown>
  ) => LeafletMarkerInstance & {
    addTo: (map: LeafletMapInstance) => LeafletMarkerInstance;
  };
}

interface NominatimAddress {
  house_number?: string;
  road?: string;
  suburb?: string;
  quarter?: string;
  village?: string;
  town?: string;
  city_district?: string;
  district?: string;
  county?: string;
  city?: string;
  state?: string;
  province?: string;
}

interface SearchSuggestion {
  id: string;
  label: string;
  lat: number;
  lng: number;
  street: string;
  wardHint: string;
  provinceHint: string;
}

export interface PickedMapLocation {
  viDo: number;
  kinhDo: number;
  diaChiGoiY?: string;
  phuongXaGoiY?: string;
  tinhGoiY?: string;
}

interface InteractiveMapPickerProps {
  viDo: number;
  kinhDo: number;
  onPickLocation: (location: PickedMapLocation) => void;
}

const TILE_PROVIDERS = [
  {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    options: {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    },
  },
  {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    options: {
      attribution: "&copy; Esri",
      maxZoom: 19,
    },
  },
] as const;

let leafletLoadPromise: Promise<LeafletGlobal> | null = null;

function loadLeaflet(): Promise<LeafletGlobal> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("SSR"));
  }
  const win = window as unknown as { L?: LeafletGlobal };
  if (win.L) {
    return Promise.resolve(win.L);
  }
  if (leafletLoadPromise) {
    return leafletLoadPromise;
  }

  leafletLoadPromise = new Promise<LeafletGlobal>((resolve, reject) => {
    if (!document.getElementById("leaflet-cdn-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-cdn-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    const existingScript = document.getElementById(
      "leaflet-cdn-js"
    ) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener("load", () => {
        if (win.L) resolve(win.L);
        else reject(new Error("Leaflet unavailable"));
      });
      existingScript.addEventListener("error", () =>
        reject(new Error("Leaflet load failed"))
      );
      return;
    }

    const script = document.createElement("script");
    script.id = "leaflet-cdn-js";
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => {
      if (win.L) resolve(win.L);
      else reject(new Error("Leaflet unavailable"));
    };
    script.onerror = () => {
      leafletLoadPromise = null;
      reject(new Error("Leaflet load failed"));
    };
    document.body.appendChild(script);
  });

  return leafletLoadPromise;
}

function formatStreetAddress(
  address?: NominatimAddress,
  fallback?: string
): string {
  if (!address) {
    return fallback ? fallback.split(",").slice(0, 2).join(", ").trim() : "";
  }
  const street = [address.house_number, address.road]
    .filter(Boolean)
    .join(" ")
    .trim();
  const area =
    address.quarter ||
    address.suburb ||
    address.city_district ||
    address.district ||
    "";
  const combined = [street, area].filter(Boolean).join(", ");
  if (combined) {
    return combined;
  }
  return fallback ? fallback.split(",").slice(0, 2).join(", ").trim() : "";
}

function extractProvinceHint(address?: NominatimAddress): string {
  if (!address) return "";
  return address.city || address.state || address.province || "";
}

function extractWardHint(address?: NominatimAddress): string {
  if (!address) return "";
  return (
    address.quarter ||
    address.suburb ||
    address.village ||
    address.town ||
    address.city_district ||
    address.district ||
    address.county ||
    ""
  );
}

async function reverseGeocode(
  lat: number,
  lng: number
): Promise<{ street?: string; wardHint?: string; provinceHint?: string } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=vi`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        display_name?: string;
        address?: NominatimAddress;
      };
      const street = formatStreetAddress(data.address, data.display_name);
      const wardHint = extractWardHint(data.address);
      const provinceHint = extractProvinceHint(data.address);
      if (street || wardHint || provinceHint) {
        return {
          street: street || undefined,
          wardHint: wardHint || undefined,
          provinceHint: provinceHint || undefined,
        };
      }
    }
  } catch {
  }

  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=vi`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        locality?: string;
        city?: string;
        principalSubdivision?: string;
      };
      const wardHint = data.locality?.trim() || undefined;
      const provinceHint =
        data.principalSubdivision?.trim() || data.city?.trim() || undefined;
      const street = [data.locality, data.city]
        .filter((v): v is string => Boolean(v && v.trim()))
        .join(", ");
      if (street || wardHint || provinceHint) {
        return {
          street: street || undefined,
          wardHint,
          provinceHint,
        };
      }
    }
  } catch {
  }

  return null;
}

async function searchPlaces(
  query: string,
  signal: AbortSignal
): Promise<SearchSuggestion[]> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=vn&limit=5&accept-language=vi&q=${encodeURIComponent(query)}`,
      { signal }
    );
    if (res.ok) {
      const list = (await res.json()) as Array<{
        place_id: number;
        display_name: string;
        lat: string;
        lon: string;
        address?: NominatimAddress;
      }>;
      if (list.length > 0) {
        return list.map((item) => ({
          id: `nom-${item.place_id}`,
          label: item.display_name,
          lat: Number(Number(item.lat).toFixed(6)),
          lng: Number(Number(item.lon).toFixed(6)),
          street: formatStreetAddress(item.address, item.display_name),
          wardHint: extractWardHint(item.address),
          provinceHint: extractProvinceHint(item.address),
        }));
      }
    }
  } catch (err) {
    if (signal.aborted) throw err;
  }

  try {
    const res = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(query + " Vietnam")}&limit=5&lat=10.7735&lon=106.7025`,
      { signal }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        features?: Array<{
          geometry?: { coordinates?: [number, number] };
          properties?: {
            osm_id?: number;
            name?: string;
            housenumber?: string;
            street?: string;
            district?: string;
            locality?: string;
            city?: string;
            state?: string;
          };
        }>;
      };
      return (data.features ?? [])
        .filter((f) => Array.isArray(f.geometry?.coordinates))
        .map((f, idx) => {
          const [lon, lat] = f.geometry!.coordinates!;
          const p = f.properties ?? {};
          const streetLine = [p.housenumber, p.street || p.name]
            .filter(Boolean)
            .join(" ");
          const wardHint = p.locality || p.district || "";
          const provinceHint = p.city || p.state || "";
          const label = [streetLine, wardHint, provinceHint]
            .filter(Boolean)
            .join(", ");
          return {
            id: `pho-${p.osm_id ?? idx}`,
            label: label || query,
            lat: Number(lat.toFixed(6)),
            lng: Number(lon.toFixed(6)),
            street: streetLine || label,
            wardHint,
            provinceHint,
          };
        });
    }
  } catch (err) {
    if (signal.aborted) throw err;
  }

  return [];
}

export function InteractiveMapPicker({
  viDo,
  kinhDo,
  onPickLocation,
}: InteractiveMapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMapInstance | null>(null);
  const markerRef = useRef<LeafletMarkerInstance | null>(null);
  const onPickRef = useRef(onPickLocation);
  onPickRef.current = onPickLocation;

  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isReversing, setIsReversing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const reverseGeocodeAndEmit = async (lat: number, lng: number) => {
    const fixedLat = Number(lat.toFixed(6));
    const fixedLng = Number(lng.toFixed(6));
    setStatusMessage(null);
    onPickRef.current({ viDo: fixedLat, kinhDo: fixedLng });

    setIsReversing(true);
    try {
      const resolved = await reverseGeocode(fixedLat, fixedLng);
      if (resolved) {
        onPickRef.current({
          viDo: fixedLat,
          kinhDo: fixedLng,
          diaChiGoiY: resolved.street,
          phuongXaGoiY: resolved.wardHint,
          tinhGoiY: resolved.provinceHint,
        });
      } else {
        setStatusMessage(
          "Đã ghim vị trí trên bản đồ. Vui lòng chọn Tỉnh/Phường và nhập địa chỉ cụ thể bên dưới."
        );
      }
    } finally {
      setIsReversing(false);
    }
  };

  useEffect(() => {
    let active = true;
    let resizeObserver: ResizeObserver | null = null;
    let activeTileLayer: LeafletTileLayerInstance | null = null;

    loadLeaflet()
      .then((L) => {
        if (!active || !mapContainerRef.current) return;
        if (mapInstanceRef.current) return;

        const map = L.map(mapContainerRef.current, {
          center: [viDo, kinhDo],
          zoom: 15,
          scrollWheelZoom: false,
        });

        const attachTileLayer = (providerIndex: number) => {
          if (!active || providerIndex >= TILE_PROVIDERS.length) {
            if (active) setMapFailed(true);
            return;
          }
          if (activeTileLayer) {
            activeTileLayer.remove();
          }
          const provider = TILE_PROVIDERS[providerIndex];
          let errorCount = 0;
          const layer = L.tileLayer(provider.url, { ...provider.options }).addTo(
            map
          );
          layer.on("tileerror", () => {
            errorCount += 1;
            if (errorCount === 3) {
              attachTileLayer(providerIndex + 1);
            }
          });
          activeTileLayer = layer;
        };

        attachTileLayer(0);

        const pinIcon = L.divIcon({
          className: "qtv-map-pin",
          html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#b11c40;transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#ffffff;"></div></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 28],
        });

        const marker = L.marker([viDo, kinhDo], {
          draggable: true,
          icon: pinIcon,
        }).addTo(map);

        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          void reverseGeocodeAndEmit(pos.lat, pos.lng);
        });

        map.on("click", (event) => {
          const { lat, lng } = event.latlng;
          marker.setLatLng([lat, lng]);
          void reverseGeocodeAndEmit(lat, lng);
        });

        mapInstanceRef.current = map;
        markerRef.current = marker;
        setMapReady(true);

        window.setTimeout(() => map.invalidateSize(), 200);
        if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
          resizeObserver = new ResizeObserver(() => map.invalidateSize());
          resizeObserver.observe(mapContainerRef.current);
        }
      })
      .catch(() => {
        if (active) setMapFailed(true);
      });

    return () => {
      active = false;
      resizeObserver?.disconnect();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([viDo, kinhDo]);
    mapInstanceRef.current.setView([viDo, kinhDo], undefined, { animate: true });
  }, [viDo, kinhDo]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) {
      setSearchResults([]);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchPlaces(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setSearchResults(results);
          setShowDropdown(true);
        }
      } catch {
        return;
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const handleSelectSuggestion = (item: SearchSuggestion) => {
    setSearchQuery(item.street || item.label);
    setShowDropdown(false);
    setStatusMessage(null);

    if (mapInstanceRef.current && markerRef.current) {
      markerRef.current.setLatLng([item.lat, item.lng]);
      mapInstanceRef.current.setView([item.lat, item.lng], 16, {
        animate: true,
      });
    }

    onPickRef.current({
      viDo: item.lat,
      kinhDo: item.lng,
      diaChiGoiY: item.street || item.label,
      phuongXaGoiY: item.wardHint || undefined,
      tinhGoiY: item.provinceHint || undefined,
    });
  };

  const handleGeolocate = () => {
    setStatusMessage(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatusMessage("Trình duyệt chưa hỗ trợ định vị.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        if (mapInstanceRef.current && markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
          mapInstanceRef.current.setView([lat, lng], 16, { animate: true });
        }
        setIsLocating(false);
        void reverseGeocodeAndEmit(lat, lng);
      },
      () => {
        setStatusMessage(
          "Không thể truy cập vị trí. Hãy bật quyền định vị hoặc chạm trực tiếp trên bản đồ."
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="relative flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => {
              if (searchResults.length > 0) setShowDropdown(true);
            }}
            onBlur={() => window.setTimeout(() => setShowDropdown(false), 180)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm địa chỉ, tòa nhà, đường để ghim vị trí..."
            className="h-10 w-full rounded-[8px] border border-border bg-white pl-9 pr-8 text-sm text-ink placeholder:text-muted-foreground/75 focus:border-primary focus:outline-none"
          />
          {isSearching ? (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          ) : null}

          {showDropdown && searchResults.length > 0 ? (
            <ul className="absolute left-0 right-0 top-[calc(100%+4px)] z-[400] max-h-56 overflow-y-auto rounded-[10px] border border-border bg-white py-1 shadow-lg">
              {searchResults.map((result) => (
                <li key={result.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectSuggestion(result);
                    }}
                    className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs text-ink transition hover:bg-[#faf6f3]"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="line-clamp-2 leading-snug">
                      {result.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <button
          type="button"
          disabled={isLocating}
          onClick={handleGeolocate}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-border bg-[#faf6f3] px-3.5 text-xs font-semibold text-ink transition hover:border-primary/40 hover:text-primary disabled:opacity-50"
        >
          {isLocating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Crosshair className="h-3.5 w-3.5 text-primary" />
          )}
          <span>Vị trí hiện tại</span>
        </button>
      </div>

      <div className="relative overflow-hidden rounded-[10px] border border-border bg-[#f5f0ec]">
        {mapFailed ? (
          <iframe
            title="Bản đồ vị trí giao hàng"
            src={buildOpenStreetMapEmbedUrl(viDo, kinhDo)}
            className="h-52 w-full border-0 sm:h-56"
            loading="lazy"
          />
        ) : (
          <div ref={mapContainerRef} className="z-0 h-52 w-full sm:h-56" />
        )}

        {!mapReady && !mapFailed ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#faf6f3]/80 text-xs text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" />
            Đang tải bản đồ...
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          {isReversing
            ? "Đang tra cứu địa chỉ từ vị trí đã chọn..."
            : "Chạm hoặc kéo ghim trên bản đồ để chọn vị trí nhận hàng."}
        </span>
      </div>

      {statusMessage ? (
        <p className="text-xs font-medium text-amber-800">{statusMessage}</p>
      ) : null}
    </div>
  );
}
