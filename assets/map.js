/* ============================================================
   Eat For Less — mapa de cobertura (Leaflet + OpenStreetMap)
   ============================================================ */
(function () {
  "use strict";

  var i18n = window.EFL_I18N || {
    t: function (key) {
      return key;
    }
  };

  function t(key, vars) {
    return i18n.t(key, vars);
  }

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
    { name: "Gaithersburg", coords: [39.1434, -77.2014], noteKey: "map.note.hq" },
    { name: "Montgomery Village", coords: [39.1775, -77.1955], noteKey: "map.note.active" },
    { name: "Redland", coords: [39.1450, -77.1560], noteKey: "map.note.active" },
    { name: "North Potomac", coords: [39.0890, -77.2320], noteKey: "map.note.active" }
  ];

  var SOON = [
    { name: "Rockville", coords: [39.0840, -77.1528], noteKey: "map.note.soon" },
    { name: "Germantown", coords: [39.1732, -77.2716], noteKey: "map.note.soon" },
    { name: "Derwood", coords: [39.1170, -77.1500], noteKey: "map.note.soon" }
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

  function popupHtml(name, note) {
    return "<strong>" + escapeHtml(name) + "</strong><br>" + escapeHtml(note);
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
      var renderFallback = function () {
        el.innerHTML = '<div class="map-fallback"><p>' + t("map.fallback") + "</p></div>";
      };
      renderFallback();
      document.addEventListener("efl:langchange", renderFallback);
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
    var searchPin = null;

    function soonTitle(place) {
      return t("map.soonTitle", { name: place.name });
    }

    ACTIVE.forEach(function (place) {
      var marker = window.L.marker(place.coords, { icon: pinIcon(false), title: place.name })
        .addTo(map)
        .bindPopup(function () {
          return popupHtml(place.name, t(place.noteKey));
        });
      markers.push({ name: place.name, marker: marker, place: place, soon: false });
    });

    if (!mini) {
      SOON.forEach(function (place) {
        var marker = window.L.marker(place.coords, { icon: pinIcon(true), title: soonTitle(place) })
          .addTo(map)
          .bindPopup(function () {
            return popupHtml(place.name, t(place.noteKey));
          });
        markers.push({ name: place.name, marker: marker, place: place, soon: true });
      });
    }

    function refreshLanguage() {
      markers.forEach(function (item) {
        var element = item.marker.getElement();
        if (element) {
          element.title = item.soon ? soonTitle(item.place) : item.place.name;
        }
        if (item.marker.isPopupOpen()) {
          var markerPopup = item.marker.getPopup();
          if (markerPopup) markerPopup.update();
        }
      });

      if (searchPin && searchPin.isPopupOpen()) {
        var searchPopup = searchPin.getPopup();
        if (searchPopup) searchPopup.update();
      }

      var zoomIn = el.querySelector(".leaflet-control-zoom-in");
      var zoomOut = el.querySelector(".leaflet-control-zoom-out");
      if (zoomIn) {
        zoomIn.title = t("map.zoomIn");
        zoomIn.setAttribute("aria-label", t("map.zoomIn"));
      }
      if (zoomOut) {
        zoomOut.title = t("map.zoomOut");
        zoomOut.setAttribute("aria-label", t("map.zoomOut"));
      }
    }

    document.addEventListener("efl:langchange", refreshLanguage);

    map.fitBounds(zone.getBounds(), { padding: mini ? [12, 12] : [36, 36], animate: false });

    if (!mini) {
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
        focusPlace: function (name, coords, soon, zoom) {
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
            .bindPopup(function () {
              return popupHtml(name, t(soon ? "map.note.soon" : "map.note.inside"));
            });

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
