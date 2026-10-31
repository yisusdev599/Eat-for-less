/* ============================================================
   Eat For Less — mapa de cobertura (Leaflet + OpenStreetMap)
   ============================================================ */
(function () {
  "use strict";

  // Zona de reparto activa: Gaithersburg y alrededores (Montgomery County, MD)
  var ZONE = [
    [39.1990, -77.2130],
    [39.1920, -77.1630],
    [39.1640, -77.1320],
    [39.1180, -77.1390],
    [39.0890, -77.1760],
    [39.0920, -77.2220],
    [39.1210, -77.2520],
    [39.1620, -77.2580],
    [39.1870, -77.2440]
  ];

  var ACTIVE = [
    { name: "Gaithersburg", coords: [39.1434, -77.2014], note: "Centro de operaciones" },
    { name: "Montgomery Village", coords: [39.1775, -77.1955], note: "Reparto activo" },
    { name: "Redland", coords: [39.1450, -77.1560], note: "Reparto activo" },
    { name: "North Potomac", coords: [39.0890, -77.2320], note: "Reparto activo" }
  ];

  var SOON = [
    { name: "Rockville", coords: [39.0840, -77.1528], note: "Muy pronto" },
    { name: "Germantown", coords: [39.1732, -77.2716], note: "Muy pronto" },
    { name: "Derwood", coords: [39.1170, -77.1500], note: "Muy pronto" }
  ];

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[character];
    });
  }

  function inZone(coords) {
    var lat = coords[0];
    var lng = coords[1];
    var inside = false;

    for (var i = 0, j = ZONE.length - 1; i < ZONE.length; j = i++) {
      var yi = ZONE[i][0];
      var xi = ZONE[i][1];
      var yj = ZONE[j][0];
      var xj = ZONE[j][1];
      var crosses = yi > lat !== yj > lat;
      if (crosses && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }

    return inside;
  }

  function pinIcon(soon) {
    return window.L.divIcon({
      className: "",
      html: '<span class="map-pin' + (soon ? " is-soon" : "") + '"></span>',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      popupAnchor: [0, -12]
    });
  }

  function init(el) {
    if (!window.L) {
      el.innerHTML =
        '<div class="map-fallback"><p>No pudimos cargar el mapa en este momento.<br>Escríbenos a <a class="text-underline-lime" href="mailto:soporte@eatforless.com">soporte@eatforless.com</a> y te confirmamos si llegamos a tu zona.</p></div>';
      return;
    }

    var mini = el.getAttribute("data-mini") === "true";

    var map = window.L.map(el, {
      zoomControl: !mini,
      scrollWheelZoom: false,
      dragging: !mini,
      touchZoom: !mini,
      doubleClickZoom: !mini,
      boxZoom: false,
      keyboard: !mini,
      tap: !mini,
      attributionControl: true
    });

    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(map);

    var zone = window.L.polygon(ZONE, {
      color: "#8caa10",
      weight: 2.5,
      opacity: 0.95,
      fillColor: "#a4c516",
      fillOpacity: 0.2,
      interactive: false
    }).addTo(map);

    var markers = [];

    ACTIVE.forEach(function (place) {
      var marker = window.L.marker(place.coords, { icon: pinIcon(false), title: place.name })
        .addTo(map)
        .bindPopup("<strong>" + escapeHtml(place.name) + "</strong><br>" + escapeHtml(place.note));
      markers.push({ name: place.name, marker: marker });
    });

    if (!mini) {
      SOON.forEach(function (place) {
        var marker = window.L.marker(place.coords, { icon: pinIcon(true), title: place.name + " (muy pronto)" })
          .addTo(map)
          .bindPopup("<strong>" + escapeHtml(place.name) + "</strong><br>" + escapeHtml(place.note));
        markers.push({ name: place.name, marker: marker });
      });
    }

    map.fitBounds(zone.getBounds(), { padding: mini ? [12, 12] : [36, 36], animate: false });

    if (!mini) {
      var searchPin = null;

      window.EFL_COVERAGE = {
        map: map,
        isInside: function (coords) {
          return inZone(coords);
        },
        reset: function () {
          if (searchPin) {
            map.removeLayer(searchPin);
            searchPin = null;
          }
          map.closePopup();
          map.stop();
          map.fitBounds(zone.getBounds(), { padding: [36, 36], animate: false });
        },
        focusPlace: function (name, coords, note, soon, zoom) {
          var match = markers.filter(function (item) {
            return item.name === name;
          })[0];

          if (searchPin) {
            map.removeLayer(searchPin);
            searchPin = null;
          }
          map.closePopup();

          if (match) {
            map.stop();
            map.setView(match.marker.getLatLng(), zoom || 14, { animate: false });
            match.marker.openPopup();
            return;
          }

          if (!coords) return;

          searchPin = window.L.marker(coords, { icon: pinIcon(soon), title: name })
            .addTo(map)
            .bindPopup("<strong>" + escapeHtml(name) + "</strong><br>" + escapeHtml(note || ""));

          map.stop();
          map.setView(coords, zoom || 12, { animate: false });
          searchPin.openPopup();
        }
      };
    }

    window.addEventListener("resize", function () {
      map.invalidateSize();
    });

    // Evita que el scroll de la página quede atrapado en el mapa.
    if (!mini) {
      el.addEventListener("focusin", function () {
        map.scrollWheelZoom.enable();
      });
      el.addEventListener("focusout", function () {
        map.scrollWheelZoom.disable();
      });
      el.addEventListener("mouseleave", function () {
        map.scrollWheelZoom.disable();
      });
    }
  }

  function boot() {
    document.querySelectorAll("[data-coverage-map]").forEach(init);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
