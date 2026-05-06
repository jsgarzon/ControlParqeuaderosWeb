/**
 * Vista de mapa con Google Maps. Carga el script de forma asíncrona.
 * Requiere REACT_APP_GOOGLE_MAPS_API_KEY en .env para mostrar el mapa.
 */
import React, { useEffect, useState, useRef } from "react";

const API_KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

/** Carga el script de Google Maps si no está ya cargado. */
function loadGoogleMapsScript() {
  if (window.google?.maps) return Promise.resolve();
  if (document.querySelector('script[src*="maps.googleapis.com"]')) {
    return new Promise((resolve) => {
      const check = () => {
        if (window.google?.maps) resolve();
        else setTimeout(check, 100);
      };
      check();
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&loading=async`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Error al cargar Google Maps"));
    document.head.appendChild(script);
  });
}

function Maps() {
  const mapRef = useRef(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!API_KEY || API_KEY === "YOUR_API_KEY_HERE") {
      setError(
        "Configura REACT_APP_GOOGLE_MAPS_API_KEY en el archivo .env para ver el mapa."
      );
      setLoading(false);
      return;
    }

    let cancelled = false;

    loadGoogleMapsScript()
      .then(() => {
        if (cancelled || !mapRef.current) return;
        const google = window.google;
        const mapEl = mapRef.current;
        const lat = "40.748817";
        const lng = "-73.985428";
        const myLatlng = new google.maps.LatLng(lat, lng);
        const mapOptions = {
          zoom: 13,
          center: myLatlng,
          scrollwheel: false,
          zoomControl: true,
        };

        const map = new google.maps.Map(mapEl, mapOptions);

        const marker = new google.maps.Marker({
          position: myLatlng,
          map: map,
          animation: google.maps.Animation.DROP,
          title: "Light Bootstrap Dashboard PRO React!",
        });

        const contentString =
          '<div class="info-window-content"><h2>Light Bootstrap Dashboard PRO React</h2>' +
          "<p>A premium Admin for React-Bootstrap, Bootstrap, React, and React Hooks.</p></div>";

        const infowindow = new google.maps.InfoWindow({
          content: contentString,
        });

        google.maps.event.addListener(marker, "click", function () {
          infowindow.open(map, marker);
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar el mapa.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <div className="map-container">
        {loading && (
          <div className="d-flex align-items-center justify-content-center p-5 text-muted">
            Cargando mapa...
          </div>
        )}
        {error && (
          <div className="d-flex align-items-center justify-content-center p-5 bg-light rounded">
            <p className="text-muted mb-0 text-center small">{error}</p>
          </div>
        )}
        <div
          id="map"
          ref={mapRef}
          style={{
            display: error || loading ? "none" : "block",
            height: "400px",
            width: "100%",
          }}
        />
      </div>
    </>
  );
}

export default Maps;
