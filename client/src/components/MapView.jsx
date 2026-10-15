import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, ExternalLink, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

// Fix Leaflet standard marker asset paths in modern bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Category-to-hue filter mapping
const CATEGORY_STYLES = {
  hotel: { filter: 'hue-rotate(160deg) saturate(1.5)', color: '#0ea5e9', label: 'Hotel & Stay' },
  stay: { filter: 'hue-rotate(160deg) saturate(1.5)', color: '#0ea5e9', label: 'Stay' },
  food: { filter: 'hue-rotate(40deg) saturate(2)', color: '#f97316', label: 'Dining & Food' },
  restaurant: { filter: 'hue-rotate(40deg) saturate(2)', color: '#f97316', label: 'Restaurant' },
  monument: { filter: 'hue-rotate(220deg) brightness(0.8)', color: '#1e3a5f', label: 'Heritage & Monument' },
  attraction: { filter: 'hue-rotate(220deg) brightness(0.8)', color: '#1e3a5f', label: 'Attraction' },
  nature: { filter: 'hue-rotate(90deg) saturate(1.4)', color: '#14b8a6', label: 'Nature' },
  beach: { filter: 'hue-rotate(110deg) saturate(1.5)', color: '#14b8a6', label: 'Beach' },
  activity: { filter: 'hue-rotate(270deg) saturate(1.6)', color: '#8b5cf6', label: 'Activity' },
  default: { filter: 'hue-rotate(0deg)', color: '#2563eb', label: 'Place' },
};

function getCategoryStyle(category = '') {
  const catKey = (category || '').toLowerCase().trim();
  for (const [key, value] of Object.entries(CATEGORY_STYLES)) {
    if (catKey.includes(key)) {
      return value;
    }
  }
  return CATEGORY_STYLES.default;
}

// Custom Leaflet DivIcon for pins with category hue filter and styling
function createCustomIcon(category, isSelected) {
  const catStyle = getCategoryStyle(category);

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        position: relative;
        width: 32px;
        height: 42px;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translate(-50%, -100%);
      ">
        <img 
          src="https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png" 
          alt="pin"
          style="
            width: 25px;
            height: 41px;
            filter: ${catStyle.filter} ${isSelected ? 'drop-shadow(0 0 6px #0ea5e9) scale(1.15)' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'};
            transition: transform 0.2s ease, filter 0.2s ease;
          "
        />
        ${
          isSelected
            ? `<div style="
                position: absolute;
                top: 8px;
                left: 50%;
                transform: translateX(-50%);
                width: 8px;
                height: 8px;
                background-color: white;
                border-radius: 50%;
                box-shadow: 0 0 4px rgba(0,0,0,0.5);
              "></div>`
            : ''
        }
      </div>
    `,
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -38],
  });
}

// Controller subcomponent to smoothly fly map to new center
function FlyToController({ center, zoom, selectedMarkerId, markers }) {
  const map = useMap();

  useEffect(() => {
    if (!center) return;
    const lat = Array.isArray(center) ? center[0] : center.lat;
    const lng = Array.isArray(center) ? center[1] : center.lng;

    if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
      map.flyTo([lat, lng], zoom || map.getZoom() || 12, {
        duration: 1.2,
        easeLinearity: 0.25,
      });
    }
  }, [center, zoom, map]);

  useEffect(() => {
    if (selectedMarkerId && markers && markers.length > 0) {
      const target = markers.find((m) => String(m.id) === String(selectedMarkerId));
      if (target && !isNaN(target.lat) && !isNaN(target.lng)) {
        map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 14), {
          duration: 1,
        });
      }
    }
  }, [selectedMarkerId, markers, map]);

  return null;
}

export default function MapView({
  center = [20.5937, 78.9629], // Default India center
  zoom = 5,
  markers = [],
  onMarkerClick,
  selectedMarkerId = null,
  height = '450px',
  className = '',
}) {
  const [isClient, setIsClient] = useState(false);
  const markerRefs = useRef({});

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Format center prop to array format [lat, lng]
  const parsedCenter = Array.isArray(center)
    ? center
    : center && center.lat !== undefined && center.lng !== undefined
    ? [center.lat, center.lng]
    : [20.5937, 78.9629];

  // Auto-open selected marker popup
  useEffect(() => {
    if (selectedMarkerId && markerRefs.current[selectedMarkerId]) {
      markerRefs.current[selectedMarkerId].openPopup();
    }
  }, [selectedMarkerId]);

  if (!isClient) {
    return (
      <div
        style={{ height }}
        className={`w-full bg-slate-100 rounded-xl flex items-center justify-center border border-slate-200 animate-pulse ${className}`}
      >
        <div className="flex items-center gap-2 text-slate-400 font-medium text-sm">
          <Compass className="w-5 h-5 animate-spin" />
          <span>Loading Interactive Map...</span>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ height }}
      className={`relative w-full rounded-xl overflow-hidden border border-slate-200 shadow-md ${className}`}
    >
      <MapContainer
        center={parsedCenter}
        zoom={zoom}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
        />

        <FlyToController
          center={parsedCenter}
          zoom={zoom}
          selectedMarkerId={selectedMarkerId}
          markers={markers}
        />

        {markers.map((marker) => {
          if (!marker || isNaN(marker.lat) || isNaN(marker.lng)) return null;
          const isSelected = String(marker.id) === String(selectedMarkerId);
          const catStyle = getCategoryStyle(marker.category);

          return (
            <Marker
              key={marker.id || `${marker.lat}-${marker.lng}`}
              position={[marker.lat, marker.lng]}
              icon={createCustomIcon(marker.category, isSelected)}
              ref={(ref) => {
                if (ref) {
                  markerRefs.current[marker.id] = ref;
                }
              }}
              eventHandlers={{
                click: () => {
                  if (onMarkerClick) {
                    onMarkerClick(marker);
                  }
                },
              }}
            >
              <Popup className="tripnest-popup">
                <div className="p-1 min-w-[180px] max-w-[240px]">
                  {marker.imageUrl && (
                    <img
                      src={marker.imageUrl}
                      alt={marker.name}
                      className="w-full h-24 object-cover rounded-lg mb-2"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: catStyle.color }}
                    >
                      {marker.category || catStyle.label}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-800 text-sm leading-tight mb-1">
                    {marker.name}
                  </h4>
                  {marker.description && (
                    <p className="text-xs text-slate-600 line-clamp-2 mb-2 leading-relaxed">
                      {marker.description}
                    </p>
                  )}
                  {marker.address && (
                    <p className="text-[11px] text-slate-400 flex items-center gap-1 mb-2">
                      <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                      <span className="truncate">{marker.address}</span>
                    </p>
                  )}
                  <Link
                    to={`/places/${marker.id}`}
                    className="inline-flex items-center justify-center gap-1 w-full py-1.5 px-3 bg-[#1e3a5f] hover:bg-[#152a45] text-white text-xs font-semibold rounded-lg transition-colors no-underline"
                  >
                    <span>View Details</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
