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
  audio.preload = "auto";
  audio.crossOrigin = "anonymous";
  let activeVoice = "";
  let audioContext = null;
  let analyser = null;
  let outputGain = null;
  let sourceNode = null;
  let scanToken = 0;

  // Detecta y omite únicamente el silencio inicial de las dos grabaciones
  // que lo necesitan. Dubai One TV y las demás voces siguen sin recorte.
  const TRIM_LEADING_SILENCE = new Set(["ahmad_alnafees", "mishary_alafasy"]);

  function prepareAudioGraph() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      if (!audioContext) {
        audioContext = new AudioContextClass();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;
        outputGain = audioContext.createGain();
        sourceNode = audioContext.createMediaElementSource(audio);
        sourceNode.connect(analyser);
        analyser.connect(outputGain);
        outputGain.connect(audioContext.destination);
      }
      return true;
    } catch (error) {
      console.warn("No se pudo analizar el inicio del Adhan:", error);
      return false;
    }
  }

  function scanAndSkipLeadingSilence(token) {
    return new Promise(resolve => {
      if (!analyser || !outputGain) {
        resolve(false);
        return;
      }
      const samples = new Float32Array(analyser.fftSize);
      let consecutiveFrames = 0;
      let settled = false;
      const startedAt = performance.now();
      const finish = (found) => {
        if (settled || token !== scanToken) return;
        settled = true;
        if (found) {
          // Retrocede ligeramente para conservar el primer sonido y no cortar
          // el comienzo de ninguna sílaba.
          audio.currentTime = Math.max(0, audio.currentTime - 0.07);
          status("Silencio inicial omitido. Reproduciendo: " + VOICES[activeVoice].name + ".");
        } else {
          audio.currentTime = 0;
          status("No se pudo detectar el inicio automáticamente; reproduciendo la grabación completa.");
        }
        outputGain.gain.setTargetAtTime(1, audioContext.currentTime, 0.015);
        resolve(found);
      };
      outputGain.gain.setValueAtTime(0, audioContext.currentTime);
      const inspect = () => {
        if (settled || token !== scanToken) return;
        analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
        const rms = Math.sqrt(sum / samples.length);
        consecutiveFrames = rms > 0.006 ? consecutiveFrames + 1 : 0;
        if (consecutiveFrames >= 3) {
          finish(true);
          return;
        }
        if (performance.now() - startedAt > 10000) {
          finish(false);
          return;
        }
        requestAnimationFrame(inspect);
      };
      requestAnimationFrame(inspect);
    });
  }
  const status = (message, isError = false) => {
    const target = document.getElementById("adhanAudioStatus");
    if (!target) return;
    target.textContent = message;
    target.style.color = isError ? "#a43b35" : "";
  };
  function stopAdhan() {
    scanToken++;
    audio.pause();
    audio.currentTime = 0;
    if (outputGain && audioContext) {
      outputGain.gain.cancelScheduledValues(audioContext.currentTime);
      outputGain.gain.setValueAtTime(1, audioContext.currentTime);
    }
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
      scanToken++;
      const token = scanToken;
      if (activeVoice !== select.value) {
        audio.pause();
        audio.src = voice.url;
        audio.load();
        activeVoice = select.value;
      }
      audio.currentTime = 0;
      status("Cargando la grabación de " + voice.name + "…");
      const needsTrim = TRIM_LEADING_SILENCE.has(select.value);
      if (needsTrim && prepareAudioGraph()) {
        await audioContext.resume();
        outputGain.gain.setValueAtTime(0, audioContext.currentTime);
        await audio.play();
        status("Analizando el comienzo de " + voice.name + "…");
        await scanAndSkipLeadingSilence(token);
      } else {
        if (outputGain && audioContext) {
          outputGain.gain.setValueAtTime(1, audioContext.currentTime);
        }
        await audio.play();
        status("Reproduciendo: " + voice.name + ".");
      }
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
    if (!/Android/i.test(navigator.userAgent)) {
      status("La reproducción nativa en segundo plano está disponible en la APK Android.", true);
      return;
    }
    const params = new URLSearchParams({ voice });
    const latitudeValue = document.getElementById("lat")?.value?.trim();
    const longitudeValue = document.getElementById("lon")?.value?.trim();
    const latitude = latitudeValue ? Number(latitudeValue) : NaN;
    const longitude = longitudeValue ? Number(longitudeValue) : NaN;
    const method = Number(document.getElementById("method")?.value || 3);
    const school = Number(document.getElementById("asr")?.value || 0);
    if (Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
        && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180) {
      params.set("lat", String(latitude));
      params.set("lon", String(longitude));
    }
    params.set("method", String(Number.isInteger(method) && method >= 0 && method <= 99 ? method : 3));
    params.set("school", String(school === 1 ? 1 : 0));
    status("Abriendo la configuración nativa de Android…");
    window.location.href = "alsunnah://configure-adhan?" + params.toString();
  }
  document.getElementById("activateNativeAdhan")?.addEventListener("click", activateNativeAdhan);
  const nativeAdhanButton = document.getElementById("activateNativeAdhan");
  if (nativeAdhanButton && !/Android/i.test(navigator.userAgent)) nativeAdhanButton.hidden = true;

  window.activateNativeAdhan = activateNativeAdhan;
  window.playSelectedAdhan = playSelectedAdhan;
  window.stopSelectedAdhan = stopAdhan;
})();