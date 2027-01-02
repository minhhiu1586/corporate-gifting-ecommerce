"use client";

import { useEffect, useRef, useState } from "react";
import { Crosshair, Loader2, MapPin, Search } from "lucide-react";
import { buildOpenStreetMapEmbedUrl } from "@/lib/checkout-utils";

interface LeafletMapInstance {
  setView: (latlng: [number, number], zoom?: number, options?: { animate?: boolean }) => void;
  on: (event: string, handler: (e: { latlng: { lat: number; lng: number } }) => void) => void;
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
  tileLayer: (url: string, options?: Record<string, unknown>) => { addTo: (map: LeafletMapInstance) => void };
  divIcon: (options: Record<string, unknown>) => unknown;
  marker: (latlng: [number, number], options?: Record<string, unknown>) => LeafletMarkerInstance & {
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

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: NominatimAddress;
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

    const existingScript = document.getElementById("leaflet-cdn-js") as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener("load", () => {
        if (win.L) resolve(win.L);
        else reject(new Error("Leaflet unavailable"));
      });
      existingScript.addEventListener("error", () => reject(new Error("Leaflet load failed")));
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

function formatStreetAddress(address?: NominatimAddress, fallback?: string): string {
  if (!address) {
    return fallback ? fallback.split(",").slice(0, 2).join(", ").trim() : "";
  }
  const street = [address.house_number, address.road].filter(Boolean).join(" ").trim();
  const area = address.quarter || address.suburb || address.city_district || address.district || "";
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

export function InteractiveMapPicker({
  viDo,
  kinhDo,
  onPickLocation,
}: InteractiveMapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMapInstance | null>(null);
  const markerRef = useRef<LeafletMarkerInstance | null>(null);
  const onPickRef = useRef(onPickLocation);
  useEffect(() => {
    onPickRef.current = onPickLocation;
  }, [onPickLocation]);

  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<NominatimResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isReversing, setIsReversing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const reverseGeocodeAndEmit = async (lat: number, lng: number) => {
    const fixedLat = Number(lat.toFixed(6));
    const fixedLng = Number(lng.toFixed(6));
    onPickRef.current({ viDo: fixedLat, kinhDo: fixedLng });

    setIsReversing(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${fixedLat}&lon=${fixedLng}&accept-language=vi`
      );
      if (!response.ok) return;
      const data = (await response.json()) as {
        display_name?: string;
        address?: NominatimAddress;
      };
      const street = formatStreetAddress(data.address, data.display_name);
      const wardHint = extractWardHint(data.address);
      const provinceHint = extractProvinceHint(data.address);
      if (street || wardHint || provinceHint) {
        onPickRef.current({
          viDo: fixedLat,
          kinhDo: fixedLng,
          diaChiGoiY: street || undefined,
          phuongXaGoiY: wardHint || undefined,
          tinhGoiY: provinceHint || undefined,
        });
      }
    } catch {
      return;
    } finally {
      setIsReversing(false);
    }
  };

  useEffect(() => {
    let active = true;
    loadLeaflet()
      .then((L) => {
        if (!active || !mapContainerRef.current) return;
        if (mapInstanceRef.current) return;

        const map = L.map(mapContainerRef.current, {
          center: [viDo, kinhDo],
          zoom: 15,
          scrollWheelZoom: false,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap",
          maxZoom: 19,
        }).addTo(map);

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
      })
      .catch(() => {
        if (active) setMapFailed(true);
      });

    return () => {
      active = false;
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
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=vn&limit=5&accept-language=vi&q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!response.ok) return;
        const data = (await response.json()) as NominatimResult[];
        setSearchResults(data);
        setShowDropdown(true);
      } catch {
        return;
      } finally {
        setIsSearching(false);
      }
    }, 380);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const handleSelectSuggestion = (item: NominatimResult) => {
    const lat = Number(Number(item.lat).toFixed(6));
    const lng = Number(Number(item.lon).toFixed(6));
    const street = formatStreetAddress(item.address, item.display_name);
    const wardHint = extractWardHint(item.address);
    const provinceHint = extractProvinceHint(item.address);

    setSearchQuery(street || item.display_name);
    setShowDropdown(false);
    setStatusMessage(null);

    if (mapInstanceRef.current && markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
      mapInstanceRef.current.setView([lat, lng], 16, { animate: true });
    }

    onPickRef.current({
      viDo: lat,
      kinhDo: lng,
      diaChiGoiY: street || item.display_name,
      phuongXaGoiY: wardHint || undefined,
      tinhGoiY: provinceHint || undefined,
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
        setStatusMessage("Không thể truy cập vị trí. Hãy chạm trực tiếp trên bản đồ.");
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
            onChange={(e) => {
              setSearchResults([]);
              setSearchQuery(e.target.value);
            }}
            placeholder="Tìm địa chỉ, tòa nhà, đường để ghim vị trí..."
            className="h-10 w-full rounded-[8px] border border-border bg-white pl-9 pr-8 text-sm text-ink placeholder:text-muted-foreground/75 focus:border-primary focus:outline-none"
          />
          {isSearching ? (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          ) : null}

          {showDropdown && searchResults.length > 0 ? (
            <ul className="absolute left-0 right-0 top-[calc(100%+4px)] z-[400] max-h-56 overflow-y-auto rounded-[10px] border border-border bg-white py-1 shadow-lg">
              {searchResults.map((result) => (
                <li key={result.place_id}>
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
                      {result.display_name}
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
          <div
            ref={mapContainerRef}
            className="z-0 h-52 w-full sm:h-56"
          />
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
            ? "Đang lấy địa chỉ từ bản đồ..."
            : "Chạm hoặc kéo ghim trên bản đồ để chọn vị trí nhận hàng."}
        </span>
      </div>

      {statusMessage ? (
        <p className="text-xs font-medium text-amber-800">{statusMessage}</p>
      ) : null}
    </div>
  );
}
