(() => {
  "use strict";
  const VOICES = {
    ahmad_alnafees: { name: "Ahmad al-Nafees", url: "https://cdn.aladhan.com/audio/adhans/a1.mp3" },
    hafiz_mustafa: { name: "Hafiz Mustafa Özcan", url: "https://cdn.aladhan.com/audio/adhans/a2.mp3" },
    mishary_dubai: { name: "Mishary Rashid Alafasy · Dubai One TV", url: "https://cdn.aladhan.com/audio/adhans/a4.mp3" },
    mishary_alafasy: { name: "Mishary Rashid Alafasy", url: "https://cdn.aladhan.com/audio/adhans/a7.mp3" },
    mansour_zahrani: { name: "Mansour Al-Zahrani", url: "https://cdn.aladhan.com/audio/adhans/a11-mansour-al-zahrani.mp3" }
  };
  const audio = new Audio();
  audio.preload = "none";
  let activeVoice = "";
  const status = (message, isError = false) => {
    const target = document.getElementById("adhanAudioStatus");
    if (!target) return;
    target.textContent = message;
    target.style.color = isError ? "#a43b35" : "";
  };
  function stopAdhan() {
    audio.pause();
    audio.currentTime = 0;
    status("Reproducción detenida.");
  }
  async function playSelectedAdhan() {
    const select = document.getElementById("voice");
    const voice = VOICES[select?.value];
    if (!voice) {
      stopAdhan();
      status("El audio está desactivado o no hay una voz válida seleccionada.");
      return false;
    }
    try {
      if (activeVoice !== select.value) {
        audio.pause();
        audio.src = voice.url;
        audio.load();
        activeVoice = select.value;
      }
      audio.currentTime = 0;
      status("Cargando la grabación de " + voice.name + "…");
      await audio.play();
      status("Reproduciendo: " + voice.name + ".");
      return true;
    } catch (error) {
      console.error("No se pudo reproducir el Adhan:", error);
      status("No se pudo reproducir el audio. Comprueba la conexión e inténtalo de nuevo.", true);
      return false;
    }
  }
  document.getElementById("previewAdhan")?.addEventListener("click", () => { void playSelectedAdhan(); });
  document.getElementById("stopAdhan")?.addEventListener("click", stopAdhan);
  document.getElementById("voice")?.addEventListener("change", () => {
    stopAdhan();
    activeVoice = "";
    status(document.getElementById("voice")?.value === "silent"
      ? "El audio está desactivado."
      : "Voz seleccionada. Pulsa Escuchar para probarla.");
  });

  function activateNativeAdhan() {
    const voice = document.getElementById("voice")?.value;
    if (!voice || voice === "silent" || !VOICES[voice]) {
      status("Selecciona primero un muazzin distinto de «Sin audio».", true);
      return;
    }
    const openNative = (coords) => {
      const params = new URLSearchParams({ voice });
      if (coords) {
        params.set("lat", String(coords.latitude));
        params.set("lon", String(coords.longitude));
      }
      status("Abriendo la configuración nativa de Android…");
      window.location.href = "alsunnah://configure-adhan?" + params.toString();
    };
    if (!navigator.geolocation) {
      openNative(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => openNative(position.coords),
      () => openNative(null),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }
  document.getElementById("activateNativeAdhan")?.addEventListener("click", activateNativeAdhan);

  window.activateNativeAdhan = activateNativeAdhan;
  window.playSelectedAdhan = playSelectedAdhan;
  window.stopSelectedAdhan = stopAdhan;
})();