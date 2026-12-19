(() => {
  "use strict";
  const VOICES = {
    ahmad_alnafees: { name: "Ahmad al-Nafees", url: "https://cdn.aladhan.com/audio/adhans/a1.mp3" },
    hafiz_mustafa: { name: "Hafiz Mustafa Özcan", url: "https://cdn.aladhan.com/audio/adhans/a2.mp3" },
    mishary_dubai: { name: "Mishary Rashid Alafasy · Dubai One TV", url: "https://cdn.aladhan.com/audio/adhans/a4.mp3" },
    mishary_alafasy: { name: "Mishary Rashid Alafasy", url: "https://cdn.aladhan.com/audio/adhans/a7.mp3" },
    mansour_zahrani: { name: "Mansour Al-Zahrani", url: "https://cdn.aladhan.com/audio/adhans/a11-mansour-al-zahrani.mp3" },
    ahmed_al_imadi: { name: "Ahmed al-Imadi", url: "https://archive.org/download/adhan.notifications/Ahmed_al_Imadi_Adhan.mp3" },
    majed_al_hamathani: { name: "Majed al-Hamathani", url: "https://archive.org/download/adhan.notifications/Majed_al_Hamathani_Adhan.mp3" },
    mokhtar_hadj_slimane: { name: "Mokhtar Hadj Slimane", url: "https://archive.org/download/adhan.notifications/Mokhtar_Hadj_Slimane_Adhan.mp3" },
    nasser_al_qatami: { name: "Nasser al-Qatami", url: "https://archive.org/download/adhan.notifications/Nasser_al_Qatami_Adhan.mp3" },
    aaqib_azeez: { name: "Aaqib Azeez", url: "https://commons.wikimedia.org/wiki/Special:Redirect/file/The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3" }
  };
  const audio = new Audio();
  audio.preload = "auto";
  let trimAudio = null;
  let audioContext = null;
  let analyser = null;
  let outputGain = null;
  let sourceNode = null;
  let scanToken = 0;
  let customAdhanUrl = null;
  let customAdhanName = "";
  const CUSTOM_DB = "als-custom-adhan";
  function openCustomDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(CUSTOM_DB, 1);
      request.onupgradeneeded = () => request.result.createObjectStore("audio");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function saveCustomAdhan(file) {
    const db = await openCustomDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").put({ blob: file, name: file.name, type: file.type }, "selected");
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    if (customAdhanUrl) URL.revokeObjectURL(customAdhanUrl);
    customAdhanUrl = URL.createObjectURL(file);
    customAdhanName = file.name;
    return customAdhanUrl;
  }
  async function loadCustomAdhan() {
    try {
      const db = await openCustomDb();
      const saved = await new Promise((resolve, reject) => {
        const request = db.transaction("audio", "readonly").objectStore("audio").get("selected");
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
      db.close();
      if (saved?.blob) {
        customAdhanUrl = URL.createObjectURL(saved.blob);
        customAdhanName = saved.name || "Adhan personalizado";
        const option = document.querySelector('#voice option[value="custom"]');
        if (option) option.textContent = "Mi propio Adhan · " + customAdhanName;
        const note = document.getElementById("customAdhanStatus");
        if (note) note.textContent = "Grabación guardada en este dispositivo: " + customAdhanName;
      }
    } catch (error) { console.warn("No se pudo cargar el Adhan personalizado:", error); }
  }

  // Detecta y omite únicamente el silencio inicial de las dos grabaciones
  // que lo necesitan. Dubai One TV y las demás voces siguen sin recorte.
  const TRIM_LEADING_SILENCE = new Set(["ahmad_alnafees", "mishary_alafasy"]);

  function prepareAudioGraph() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      if (!trimAudio) {
        trimAudio = new Audio();
        trimAudio.preload = "auto";
        trimAudio.crossOrigin = "anonymous";
      }
      if (!audioContext) {
        audioContext = new AudioContextClass();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;
        outputGain = audioContext.createGain();
        sourceNode = audioContext.createMediaElementSource(trimAudio);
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
          trimAudio.currentTime = Math.max(0, trimAudio.currentTime - 0.07);
          status("Silencio inicial omitido. Reproduciendo: " + (VOICES[document.getElementById("voice")?.value]?.name || "el muazzin") + ".");
        } else {
          trimAudio.currentTime = 0;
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
    if (trimAudio) { trimAudio.pause(); trimAudio.currentTime = 0; }
    if (outputGain && audioContext) {
      outputGain.gain.cancelScheduledValues(audioContext.currentTime);
      outputGain.gain.setValueAtTime(1, audioContext.currentTime);
    }
    status("Reproducción detenida.");
  }
  async function playSelectedAdhan() {
    const select = document.getElementById("voice");
    const voice = select?.value === "custom" && customAdhanUrl
      ? { name: customAdhanName || "Mi propio Adhan", url: customAdhanUrl }
      : VOICES[select?.value];
    if (!voice) {
      stopAdhan();
      status("El audio está desactivado o no hay una voz válida seleccionada.");
      return false;
    }

    const needsTrim = TRIM_LEADING_SILENCE.has(select.value);
    try {
      scanToken++;
      const token = scanToken;

      if (needsTrim && prepareAudioGraph()) {
        if (trimAudio.src !== voice.url) {
          trimAudio.pause();
          trimAudio.src = voice.url;
          trimAudio.load();
        }
        trimAudio.currentTime = 0;
        await audioContext.resume();
        outputGain.gain.setValueAtTime(0, audioContext.currentTime);
        await trimAudio.play();
        status("Analizando el comienzo de " + voice.name + "…");
        const silenceDetected = await scanAndSkipLeadingSilence(token);
        if (!silenceDetected) {
          // Si el CDN no permite analizar el audio con CORS, usamos el
          // reproductor directo para que el usuario no escuche silencio.
          trimAudio.pause();
          if (audio.src !== voice.url) {
            audio.src = voice.url;
            audio.load();
          }
          await audio.play();
          status("Reproduciendo: " + voice.name + " (sin análisis del silencio inicial).");
        }
      } else {
        if (audio.src !== voice.url) {
          audio.pause();
          audio.src = voice.url;
          audio.load();
        }
        audio.currentTime = 0;
        await audio.play();
        status("Reproduciendo: " + voice.name + ".");
      }
      return true;
    } catch (error) {
      console.warn("No se pudo analizar el inicio del Adhan:", error);
      if (needsTrim) {
        try {
          // Si el servidor no permite CORS para el análisis Web Audio,
          // reproducimos el mismo archivo en un elemento normal sin CORS.
          stopAdhan();
          if (audio.src !== voice.url) {
            audio.src = voice.url;
            audio.load();
          }
          await audio.play();
          status("Reproduciendo: " + voice.name + " (sin análisis del silencio inicial).");
          return true;
        } catch (fallbackError) {
          console.error("Tampoco se pudo reproducir el audio de respaldo:", fallbackError);
        }
      } else {
        console.error("No se pudo reproducir el Adhan:", error);
      }
      status("No se pudo reproducir el audio. Comprueba la conexión e inténtalo de nuevo.", true);
      return false;
    }
  }
  document.getElementById("customAdhanFile")?.addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const note = document.getElementById("customAdhanStatus");
    if (!file.type.startsWith("audio/") && !/\\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name)) {
      if (note) note.textContent = "El archivo no parece ser un audio compatible.";
      event.target.value = "";
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      if (note) note.textContent = "El archivo supera el límite de 15 MB.";
      event.target.value = "";
      return;
    }
    try {
      stopAdhan();
      await saveCustomAdhan(file);
      const option = document.querySelector('#voice option[value="custom"]');
      if (option) option.textContent = "Mi propio Adhan · " + file.name;
      const select = document.getElementById("voice");
      if (select) select.value = "custom";
      if (note) note.textContent = "Adhan guardado en este dispositivo: " + file.name;
      status("Tu Adhan está guardado. Pulsa Escuchar para probarlo.");
    } catch (error) {
      console.error("No se pudo guardar el Adhan:", error);
      if (note) note.textContent = "No se pudo guardar el archivo. Comprueba el espacio disponible del dispositivo.";
    }
  });
  void loadCustomAdhan();
  document.getElementById("previewAdhan")?.addEventListener("click", () => { void playSelectedAdhan(); });
  document.getElementById("stopAdhan")?.addEventListener("click", stopAdhan);
  document.getElementById("voice")?.addEventListener("change", () => {
    stopAdhan();
    status(document.getElementById("voice")?.value === "silent"
      ? "El audio está desactivado."
      : "Voz seleccionada. Pulsa Escuchar para probarla.");
  });

  function activateNativeAdhan() {
    const voice = document.getElementById("voice")?.value;
    if (!voice || voice === "silent" || voice === "custom" || !VOICES[voice]) {
      status(voice === "custom" ? "El Adhan personalizado se puede escuchar con la aplicación abierta; la reproducción nativa requiere una voz integrada." : "Selecciona primero un muazzin distinto de «Sin audio».", true);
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