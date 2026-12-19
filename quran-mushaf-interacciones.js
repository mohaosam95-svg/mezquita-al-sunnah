(() => {
  'use strict';

  if (window.__ALS_MUSHAF_INTERACCIONES_V2__) return;
  window.__ALS_MUSHAF_INTERACCIONES_V2__ = true;

  const API = 'https://api.alquran.cloud/v1';
  const STORE = 'als_mushaf_marcadores';
  const $ = id => document.getElementById(id);
  const t = value => window.alsTranslateText ? window.alsTranslateText(value) : value;

  let vectorActual = null;
  let paginaActual = 1;
  let audioActual = null;
  let audioRequestId = 0;
  let recitadorActual = localStorage.getItem('als_mushaf_reciter') || 'ar.alafasy';
  let pulsacion = null;
  let temporizador = null;

  const edicionesCache = new Map();
  const READ_QUEUE = 'als_mushaf_lecturas_pendientes';
  let syncingReads = false;

  function readQueue() {
    try {
      const value = JSON.parse(localStorage.getItem(READ_QUEUE) || '[]');
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function writeQueue(value) {
    localStorage.setItem(READ_QUEUE, JSON.stringify(value));
  }

  function newSessionId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 3 | 8)).toString(16);
    });
  }

  async function sincronizarLecturas() {
    const sb = window.mezquitaSupabase;
    if (syncingReads || !sb) return;
    syncingReads = true;

    try {
      const { data } = await sb.auth.getSession();
      if (!data?.session) return;

      const queue = readQueue();

      while (queue.length) {
        const item = queue[0];
        const { error } = await sb.rpc('record_quran_reading_session_for_date', {
          p_session_id: item.id,
          p_ayah_count: item.count,
          p_recorded_at: item.recordedAt || new Date().toISOString()
        });

        if (error) {
          console.error('Lectura pendiente de sincronizar:', error.message);
          break;
        }

        queue.shift();
        writeQueue(queue);
        window.dispatchEvent(new CustomEvent('als:quran-reading-saved', {
          detail: { count: item.count }
        }));
        window.dispatchEvent(new CustomEvent('als:podiums-refresh'));
      }
    } catch (error) {
      console.error('Error sincronizando lectura:', error);
    } finally {
      syncingReads = false;
    }
  }

  function leerMarcadores() {
    try {
      const datos = JSON.parse(localStorage.getItem(STORE));
      return {
        paginas: Array.isArray(datos?.paginas) ? datos.paginas : [],
        aleyas: Array.isArray(datos?.aleyas) ? datos.aleyas : []
      };
    } catch {
      return { paginas: [], aleyas: [] };
    }
  }

  function guardarMarcadores(datos) {
    localStorage.setItem(STORE, JSON.stringify(datos));
  }

  function idiomaActual() {
    const selector = $('language');
    const valor = localStorage.getItem('als_mushaf_language') ||
      selector?.value ||
      localStorage.getItem('als_idioma') ||
      localStorage.getItem('idioma') ||
      'es';

    const v = String(valor).toLowerCase();
    if (v.startsWith('ar')) return 'ar';
    if (v.startsWith('en')) return 'en';
    return 'es';
  }

  async function consultar(url) {
    const respuesta = await fetch(url);
    if (!respuesta.ok) throw new Error('HTTP ' + respuesta.status);
    const json = await respuesta.json();

    if (json.code && json.code !== 200) {
      throw new Error(json.status || 'Error de la API');
    }
    return json.data;
  }

  async function obtenerEdiciones(idioma, tipo) {
    const clave = idioma + ':' + tipo;
    if (edicionesCache.has(clave)) return edicionesCache.get(clave);

    const promesa = consultar(
      `${API}/edition?format=text&language=${encodeURIComponent(idioma)}&type=${encodeURIComponent(tipo)}`
    ).then(datos => Array.isArray(datos) ? datos : []);

    edicionesCache.set(clave, promesa);
    return promesa;
  }

  function elegirEdicion(ediciones, idioma) {
    if (!ediciones.length) return null;

    const preferida = idioma === 'es'
      ? ['es.cortes']
      : idioma === 'en'
        ? ['en.sahih']
        : [];

    for (const id of preferida) {
      const encontrada = ediciones.find(e => e.identifier === id);
      if (encontrada) return encontrada;
    }

    return ediciones[0];
  }

  function crearElemento(tag, contenido, clase) {
    const elemento = document.createElement(tag);
    if (clase) elemento.className = clase;
    elemento.textContent = contenido || '';
    return elemento;
  }

  function detenerAudio() {
    audioRequestId++;
    if (audioActual) {
      audioActual.pause();
      audioActual.currentTime = 0;
      audioActual = null;
    }
  }

  async function reproducirAleya(surah, ayah) {
    detenerAudio();
    const requestId = audioRequestId;
    const recitador = localStorage.getItem('als_mushaf_reciter') || 'ar.alafasy';
    let audio = null;
    try {
      const dato = await consultar(
        `${API}/ayah/${surah}:${ayah}/${encodeURIComponent(recitador)}`
      );
      if (requestId !== audioRequestId) return false;
      if (!dato?.audio) throw new Error('Audio no disponible');
      audio = new Audio(dato.audio);
      audioActual = audio;
      audio.addEventListener('ended', () => {
        if (audioActual === audio) audioActual = null;
      }, { once: true });
      await audio.play();
      return true;
    } catch (error) {
      if (audioActual === audio) audioActual = null;
      console.error('Error reproduciendo aleya:', error);
      alert(t('No se pudo reproducir esta aleya.'));
      return false;
    }
  }

  window.ALS_MUSHAF_AUDIO = {
    playAyah: reproducirAleya,
    stop: detenerAudio,
    setReciter(value) {
      localStorage.setItem('als_mushaf_reciter', value);
    }
  };

  function crearModal() {
    $('als-ayah-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'als-ayah-modal';

    const panel = document.createElement('div');
    panel.className = 'als-ayah-panel';

    const cerrar = crearElemento('button', '✕');
    cerrar.type = 'button';
    cerrar.className = 'als-ayah-close';
    cerrar.onclick = () => {
      detenerAudio();
      modal.remove();
    };

    const contenido = document.createElement('div');
    contenido.id = 'als-ayah-contenido';

    panel.append(cerrar, contenido);
    modal.appendChild(panel);
    document.body.appendChild(modal);

    modal.addEventListener('click', e => {
      if (e.target === modal) {
        detenerAudio();
        modal.remove();
      }
    });

    return contenido;
  }

  async function cargarTextoEdicion(surah, ayah, edicion) {
    if (!edicion) return null;
    const dato = await consultar(
      `${API}/ayah/${surah}:${ayah}/${encodeURIComponent(edicion.identifier)}`
    );
    return dato?.text || null;
  }

  async function mostrarAleya(surah, ayah) {
    const contenido = crearModal();
    const idioma = idiomaActual();

    contenido.appendChild(
      crearElemento('p', 'Cargando información de la aleya…', 'als-ayah-cargando')
    );

    try {
      const [arabe, traducciones, tafsirAr, tafsirEs] = await Promise.all([
        consultar(`${API}/ayah/${surah}:${ayah}`),
        idioma === 'ar'
          ? Promise.resolve([])
          : obtenerEdiciones(idioma, 'translation').catch(() => []),
        obtenerEdiciones('ar', 'tafsir').catch(() => []),
        obtenerEdiciones('es', 'tafsir').catch(() => [])
      ]);

      contenido.replaceChildren();

      contenido.appendChild(
        crearElemento('h2', `Sura ${surah} · Aleya ${ayah}`, 'als-ayah-titulo')
      );

      contenido.appendChild(
        crearElemento('div', arabe?.text || '', 'als-ayah-arabe')
      );

      if (idioma !== 'ar') {
        contenido.appendChild(crearElemento('h3', 'Traducción'));
        const edicion = elegirEdicion(traducciones, idioma);

        let textoTraduccion = 'No hay una traducción disponible para este idioma.';
        if (edicion) {
          try {
            textoTraduccion =
              await cargarTextoEdicion(surah, ayah, edicion) || textoTraduccion;
          } catch {}
        }

        contenido.appendChild(
          crearElemento('p', textoTraduccion, 'als-ayah-traduccion')
        );
      }

      contenido.appendChild(crearElemento('h3', 'Recitación'));

      const reproductor = document.createElement('div');
      reproductor.className = 'als-ayah-reproductor';

      const reproducir = crearElemento('button', '▶ Reproducir');
      reproducir.type = 'button';
      reproducir.onclick = () => {
        window.ALS_MUSHAF_AUDIO.playAyah(surah, ayah);
      };

      const parar = crearElemento('button', '■ Detener');
      parar.type = 'button';
      parar.onclick = detenerAudio;

      reproductor.append(reproducir, parar);
      contenido.appendChild(reproductor);

      contenido.appendChild(crearElemento('h3', 'Tafsir en árabe'));
      await mostrarTafsir(
        contenido, surah, ayah, tafsirAr, 'ar',
        localStorage.getItem('als_mushaf_tafsir_ar')
      );

      contenido.appendChild(crearElemento('h3', 'Tafsir en español'));
      await mostrarTafsir(
        contenido, surah, ayah, tafsirEs, 'es',
        localStorage.getItem('als_mushaf_tafsir_es')
      );

      const clave = `${surah}:${ayah}`;
      const botonGuardar = crearElemento('button', '');
      botonGuardar.type = 'button';

      function actualizarGuardar() {
        botonGuardar.textContent = leerMarcadores().aleyas.includes(clave)
          ? '★ Aleya guardada'
          : '☆ Guardar aleya';
      }

      actualizarGuardar();

      botonGuardar.onclick = () => {
        const datos = leerMarcadores();
        const i = datos.aleyas.indexOf(clave);
        if (i >= 0) datos.aleyas.splice(i, 1);
        else datos.aleyas.push(clave);
        guardarMarcadores(datos);
        actualizarGuardar();
      };

      contenido.appendChild(botonGuardar);

    } catch (error) {
      console.error('Error al consultar la aleya:', error);
      contenido.replaceChildren(
        crearElemento('h2', `Sura ${surah} · Aleya ${ayah}`),
        crearElemento('p', 'No se ha podido cargar toda la información. Comprueba la conexión e inténtalo de nuevo.')
      );
    }
  }

  async function mostrarTafsir(contenido, surah, ayah, ediciones, idioma, seleccionada) {
    const edicion = ediciones.find(e => e.identifier === seleccionada) ||
      elegirEdicion(ediciones, idioma);

    if (!edicion) {
      contenido.appendChild(
        crearElemento('p', 'No hay una edición de tafsir disponible en este idioma.')
      );
      return;
    }

    const zona = crearElemento('p', 'Cargando tafsir…', 'als-ayah-tafsir');
    contenido.appendChild(zona);

    try {
      zona.textContent =
        await cargarTextoEdicion(surah, ayah, edicion) ||
        'No hay contenido disponible para esta aleya.';
    } catch (error) {
      console.error('Error de tafsir:', error);
      zona.textContent = 'No se pudo cargar el tafsir.';
    }
  }

  function identificarAleya(evento, canvas) {
    if (!vectorActual || typeof vectorActual.hitTest !== 'function') {
      return null;
    }

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const escalaX = rect.width / vectorActual.width;
    const escalaY = rect.height / vectorActual.height;

    const x = (evento.clientX - rect.left) / escalaX;
    const y = (evento.clientY - rect.top) / escalaY;

    const palabra = vectorActual.hitTest(x, y);

    if (!palabra || !palabra.surah || !palabra.ayah) return null;

    return {
      surah: Number(palabra.surah),
      ayah: Number(palabra.ayah)
    };
  }

  function cancelarPulsacion() {
    clearTimeout(temporizador);
    pulsacion = null;
  }

  function conectarCanvas(canvas) {
    if (canvas.dataset.alsLongPress === '1') return;
    canvas.dataset.alsLongPress = '1';

    canvas.addEventListener('pointerdown', evento => {
      if (evento.pointerType === 'mouse' && evento.button !== 0) return;

      cancelarPulsacion();

      pulsacion = {
        x: evento.clientX,
        y: evento.clientY,
        evento,
        completada: false
      };

      const referencia = pulsacion;

      temporizador = setTimeout(() => {
        if (pulsacion !== referencia) return;

        const aleya = identificarAleya(referencia.evento, canvas);
        referencia.completada = true;

        if (aleya) {
          navigator.vibrate?.(35);
          mostrarAleya(aleya.surah, aleya.ayah);
        } else {
          console.warn('No se encontró una aleya en esa posición.');
        }
      }, 2000);
    });

    canvas.addEventListener('pointermove', evento => {
      if (!pulsacion) return;

      if (
        Math.abs(evento.clientX - pulsacion.x) > 14 ||
        Math.abs(evento.clientY - pulsacion.y) > 14
      ) {
        cancelarPulsacion();
      }
    });

    ['pointerup', 'pointercancel', 'pointerleave'].forEach(tipo => {
      canvas.addEventListener(tipo, cancelarPulsacion);
    });

    canvas.addEventListener('contextmenu', evento => {
      evento.preventDefault();
    });
  }

  function actualizarBotonPagina() {
    const boton = $('als-mushaf-marcador-pagina');
    if (!boton) return;

    boton.textContent = leerMarcadores().paginas.includes(paginaActual)
      ? '★'
      : '☆';
  }

  function mostrarMarcadores() {
    const contenido = crearModal();
    const datos = leerMarcadores();

    contenido.appendChild(crearElemento('h2', 'Mis marcadores'));
    contenido.appendChild(crearElemento('h3', 'Páginas'));

    if (!datos.paginas.length) {
      contenido.appendChild(crearElemento('p', 'Todavía no has guardado páginas.'));
    }

    datos.paginas.sort((a, b) => a - b).forEach(numero => {
      const boton = crearElemento('button', `Abrir página ${numero}`);
      boton.onclick = () => {
        $('als-ayah-modal')?.remove();
        window.ALS_MUSHAF?.open(numero);
      };
      contenido.appendChild(boton);
    });

    contenido.appendChild(crearElemento('h3', 'Aleyas'));

    if (!datos.aleyas.length) {
      contenido.appendChild(crearElemento('p', 'Todavía no has guardado aleyas.'));
    }

    datos.aleyas.forEach(clave => {
      const [surah, ayah] = clave.split(':').map(Number);
      const boton = crearElemento('button', `Sura ${surah} · Aleya ${ayah}`);
      boton.onclick = () => {
        $('als-ayah-modal')?.remove();
        mostrarAleya(surah, ayah);
      };
      contenido.appendChild(boton);
    });
  }

  function mostrarAjustes() {
    $('als-mushaf-ajustes')?.remove();

    const modal = document.createElement('div');
    modal.id = 'als-mushaf-ajustes';
    Object.assign(modal.style, {
      position:'fixed', inset:'0', zIndex:'2147483646',
      display:'flex', alignItems:'center', justifyContent:'center',
      padding:'18px', background:'#000b'
    });

    const panel = document.createElement('section');
    Object.assign(panel.style, {
      width:'min(440px,100%)', maxHeight:'85dvh', overflowY:'auto',
      display:'grid', gap:'10px', padding:'22px',
      borderRadius:'18px', background:'#faf7ed', color:'#183c28'
    });

    const titulo = crearElemento('h2','Ajustes del Mushaf');
    const cerrar = crearElemento('button','Cerrar');
    cerrar.type = 'button';
    cerrar.onclick = () => modal.remove();

    const agregarSelect = (nombre, opciones, valor, cambio) => {
      const label = crearElemento('label', nombre);
      const select = document.createElement('select');
      Object.assign(select.style, {
        width:'100%', padding:'12px', borderRadius:'9px'
      });
      opciones.forEach(([v,t]) => {
        const opcion = crearElemento('option', t);
        opcion.value = v;
        select.append(opcion);
      });
      select.value = valor;
      select.onchange = () => cambio(select.value);
      panel.append(label, select);
    };

    agregarSelect('Apariencia',
      [['light','Claro'],['dark','Oscuro']],
      localStorage.getItem('als_mushaf_theme') || 'light',
      v => window.ALS_MUSHAF?.setTheme(v)
    );

    agregarSelect('Idioma de traducción',
      [['es','Español'],['en','English'],['ar','العربية']],
      idiomaActual(),
      v => {
        localStorage.setItem('als_mushaf_language', v);
        const selector = document.getElementById('language');
        if (selector) selector.value = v;
      }
    );

    agregarSelect('Recitador',
      [
        ['ar.alafasy','Mishary Alafasy'],
        ['ar.abdurrahmaansudais','Abdul Rahman Al-Sudais'],
        ['ar.husary','Mahmoud Al-Husary'],
        ['ar.minshawi','Mohamed Al-Minshawi']
      ],
      recitadorActual,
      v => {
        recitadorActual = v;
        localStorage.setItem('als_mushaf_reciter', v);
      }
    );

    const estadoTafsir = crearElemento('p', 'Cargando ediciones de tafsir…');
    panel.appendChild(estadoTafsir);

    Promise.all([
      obtenerEdiciones('ar', 'tafsir'),
      obtenerEdiciones('es', 'tafsir')
    ]).then(([ar, es]) => {
      estadoTafsir.remove();

      const listaAr = ar.map(e => [
        e.identifier, e.name || e.englishName || e.identifier
      ]);
      const listaEs = es.map(e => [
        e.identifier, e.name || e.englishName || e.identifier
      ]);

      if (listaAr.length) {
        agregarSelect('Edición del tafsir en árabe', listaAr,
          localStorage.getItem('als_mushaf_tafsir_ar') ||
            elegirEdicion(ar, 'ar')?.identifier || listaAr[0][0],
          v => localStorage.setItem('als_mushaf_tafsir_ar', v));
      } else {
        panel.appendChild(crearElemento('p',
          'No hay ediciones de tafsir árabe disponibles.'));
      }

      if (listaEs.length) {
        agregarSelect('Edición del tafsir en español', listaEs,
          localStorage.getItem('als_mushaf_tafsir_es') ||
            elegirEdicion(es, 'es')?.identifier || listaEs[0][0],
          v => localStorage.setItem('als_mushaf_tafsir_es', v));
      } else {
        panel.appendChild(crearElemento('p',
          'La API no ofrece actualmente ediciones de tafsir en español.'));
      }
    }).catch(error => {
      console.error('Error cargando ediciones:', error);
      estadoTafsir.textContent = 'No se pudieron cargar las ediciones de tafsir.';
    });

    panel.prepend(titulo);
    panel.append(cerrar);
    modal.append(panel);
    document.body.append(modal);
    modal.addEventListener('click', e => {
      if (e.target === modal) modal.remove();
    });
  }

  async function salirAlInicio() {
    const respuesta = prompt(t('¿Cuántas ayat has leído?'));

    if (respuesta !== null && respuesta.trim() !== '') {
      const cantidad = Number(respuesta.trim());
      if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 6236) {
        alert(t('Introduce un número entero entre 1 y 6236. No se ha registrado ninguna lectura.'));
        return;
      }

      const confirmar = confirm(t(
        `¿Confirmas registrar ${cantidad} aleyas leídas en tu historial y en el podio?`
      ));
      if (confirmar) {
        const queue = readQueue();
        queue.push({
          id: newSessionId(),
          count: cantidad,
          recordedAt: new Date().toISOString()
        });
        writeQueue(queue);
        await sincronizarLecturas();
      }
    }

    window.ALS_MUSHAF?.close();
    document.querySelector('[data-go="home"]')?.click();
  }

  window.alsOpenMushafSettings = mostrarAjustes;

  function crearControles() {
    const barra = $('als-golden-controls');
    if (!barra) return;

    // Eliminar las flechas que ya no se utilizan.
    $('als-golden-prev')?.remove();
    $('als-golden-next')?.remove();

    const crearBoton = (id, simbolo, titulo, accion) => {
      if ($(id)) return;

      const boton = crearElemento('button', simbolo);
      boton.id = id;
      boton.type = 'button';
      boton.title = titulo;
      boton.setAttribute('aria-label', titulo);
      boton.className = 'als-mushaf-flotante';
      boton.onclick = evento => {
        evento.stopPropagation();
        accion();
      };
      barra.appendChild(boton);
    };

    crearBoton('als-mushaf-home', '⌂', 'Inicio', salirAlInicio);

    crearBoton('als-mushaf-settings', '⚙',
      'Ajustes del Mushaf', mostrarAjustes);

    crearBoton('als-mushaf-marcador-pagina', '☆', 'Guardar página', () => {
      const datos = leerMarcadores();
      const i = datos.paginas.indexOf(paginaActual);

      if (i >= 0) datos.paginas.splice(i, 1);
      else datos.paginas.push(paginaActual);

      guardarMarcadores(datos);
      actualizarBotonPagina();
    });

    crearBoton('als-mushaf-lista-marcadores', '★', 'Ver marcadores', mostrarMarcadores);

    actualizarBotonPagina();
  }

  function instalarEstilos() {
    if ($('als-mushaf-interacciones-css')) return;

    const estilo = document.createElement('style');
    estilo.id = 'als-mushaf-interacciones-css';
    estilo.textContent = `
      #als-golden-controls {
        pointer-events:none!important;
      }
      #als-golden-controls.visible {
        opacity:1!important;
        visibility:visible!important;
      }
      .als-mushaf-flotante {
        position:absolute!important;
        pointer-events:auto!important;
        z-index:20!important;
        width:46px!important;
        height:46px!important;
        border:1px solid #d5bd70!important;
        border-radius:50%!important;
        background:#14532d!important;
        color:#f4d77d!important;
        font-size:23px!important;
        box-shadow:0 3px 12px #0008!important;
        display:grid!important;
        place-items:center!important;
        padding:0!important;
        margin:0!important;
      }
      #als-mushaf-home {
        bottom:18px!important;
        left:14px!important;
        top:auto!important;
      }
      #als-mushaf-settings {
        bottom:18px!important;
        right:14px!important;
        top:auto!important;
      }
      #als-mushaf-marcador-pagina {
        bottom:18px!important;
        right:14px!important;
      }
      #als-mushaf-lista-marcadores {
        bottom:18px!important;
        left:14px!important;
      }
      #als-ayah-modal {
        position:fixed;
        inset:0;
        z-index:2147483647;
        display:flex;
        align-items:flex-end;
        justify-content:center;
        background:rgba(0,0,0,.10);
      }
      .als-ayah-panel {
        width:min(760px,100%);
        max-height:58dvh;
        overflow-y:auto;
        box-sizing:border-box;
        padding:22px 18px calc(28px + env(safe-area-inset-bottom));
        border-radius:22px 22px 0 0;
        background:#faf7ed;
        color:#183c28;
      }
      .als-ayah-close {
        position:sticky;
        top:0;
        float:right;
        border:0;
        border-radius:50%;
        padding:9px 13px;
        background:#14532d;
        color:white;
        font-size:19px;
      }
      .als-ayah-titulo {
        text-align:center;
        clear:both;
      }
      .als-ayah-arabe {
        direction:rtl;
        text-align:center;
        font-family:"Noto Naskh Arabic","Amiri",serif;
        font-size:30px;
        line-height:2.1;
        padding:18px 8px;
        color:#173c28;
      }
      .als-ayah-panel h3 {
        border-bottom:1px solid #d8c99e;
        padding-bottom:7px;
        margin-top:22px;
      }
      .als-ayah-traduccion,.als-ayah-tafsir {
        white-space:pre-wrap;
        line-height:1.9;
        font-size:16px;
        color:#343c35;
      }
      .als-ayah-reproductor {
        display:flex;
        gap:10px;
        flex-wrap:wrap;
        margin:16px 0;
      }
      .als-ayah-panel button {
        border:1px solid #c9b77d;
        border-radius:10px;
        padding:11px 14px;
        margin:5px;
        background:#14532d;
        color:white;
      }
    `;
    document.head.appendChild(estilo);
  }

  window.addEventListener('als:mushaf-page-ready', evento => {
    const detalle = evento.detail || {};
    vectorActual = detalle.vector || null;
    paginaActual = Number(detalle.page) || 1;

    if (detalle.canvas) conectarCanvas(detalle.canvas);
    actualizarBotonPagina();
  });

  instalarEstilos();
  crearControles();

  window.addEventListener('online', sincronizarLecturas);
  window.mezquitaSupabase?.auth?.onAuthStateChange(() => {
    setTimeout(sincronizarLecturas, 250);
  });
  sincronizarLecturas();

  console.log('Interacciones del Mushaf instaladas.');
})();
