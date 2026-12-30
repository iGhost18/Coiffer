import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./mappinpicker.css";

// Work type helpers
export const isMobile = (t) => t === "mobile" || t === "both";
export const isStationed = (t) => t === "stationed" || t === "both";
export const toggleWorkType = (current, type) => {
  const m = type === "mobile" ? !isMobile(current) : isMobile(current);
  const s = type === "stationed" ? !isStationed(current) : isStationed(current);
  return m && s ? "both" : m ? "mobile" : s ? "stationed" : "";
};
export const workTypeLabel = (t) =>
  ({ mobile: "Mobile barber", stationed: "Stationed", both: "Mobile and stationed" }[t] || "—");

const pinIcon = L.divIcon({
  className: "",
  html: '<div style="font-size:34px;line-height:34px">📍</div>',
  iconSize: [34, 34],
  iconAnchor: [17, 32],
});

export default function MapPinPicker({ value, onChange }) {
  const boxRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");

  const pick = ({ lat, lng }) => onChangeRef.current({ lat, lng });

  useEffect(() => {
    const map = L.map(boxRef.current).setView([9.08, 8.68], 6); // Nigeria
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);
    map.on("click", (e) => pick(e.latlng));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Keep the pin in step with the saved value
  useEffect(() => {
    const map = mapRef.current;
    if (!map || value?.lat == null || value?.lng == null) return;
    const point = [value.lat, value.lng];
    if (!markerRef.current) {
      markerRef.current = L.marker(point, { draggable: true, icon: pinIcon }).addTo(map);
      markerRef.current.on("dragend", (e) => pick(e.target.getLatLng()));
    } else {
      markerRef.current.setLatLng(point);
    }
    map.setView(point, Math.max(map.getZoom(), 17));
  }, [value?.lat, value?.lng]);

  const search = async () => {
    if (!query.trim()) return;
    setStatus("Searching…");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
      );
      const [hit] = await res.json();
      if (!hit) return setStatus("Not found. Try a nearby street or area, then drag the pin.");
      pick({ lat: Number(hit.lat), lng: Number(hit.lon) });
      setStatus("Now drag the pin onto your exact door.");
    } catch {
      setStatus("Search failed. Tap the map instead.");
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return setStatus("Your browser can't share location.");
    setStatus("Finding you…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        pick({ lat: p.coords.latitude, lng: p.coords.longitude });
        setStatus("Check the pin and drag it if it's off.");
      },
      () => setStatus("Couldn't get your location. Tap the map instead."),
      { enableHighAccuracy: true, timeout: 20000 }
    );
  };

  return (
    <div className="pin-picker">
      <div className="pin-search">
        <input
          className="pin-input"
          value={query}
          placeholder="Search street or area"
          aria-label="Search street or area"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
        />
        <button type="button" className="pin-btn pin-btn--dark" onClick={search}>Search</button>
      </div>
      <button type="button" className="pin-btn pin-btn--light" onClick={useMyLocation}>
        📍 I'm at my shop now
      </button>
      <div ref={boxRef} className="pin-map" />
      <p className="pin-status">{status || (value?.lat != null ? "Pin set." : "Tap the map to drop your pin.")}</p>
    </div>
  );
}