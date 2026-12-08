(function (global) {
  var ZONES = [
    { zone: "O Morrazo", names: ["Bueu", "Cangas", "Cangas do Morrazo", "Marín", "Moaña"] },
    { zone: "Vigo", names: ["Baiona", "Fornelos de Montes", "Gondomar", "Mos", "Nigrán", "Pazos de Borbén", "O Porriño", "Redondela", "Soutomaior", "Vigo"] },
    { zone: "Pontevedra", names: ["Barro", "Campo Lameiro", "Cerdedo-Cotobade", "Cotobade", "A Lama", "Poio", "Ponte Caldelas", "Pontevedra", "Vilaboa"] },
    { zone: "O Salnés", names: ["Cambados", "O Grove", "A Illa de Arousa", "Meaño", "Meis", "Ribadumia", "Sanxenxo", "Vilagarcía de Arousa", "Vilanova de Arousa"] },
    { zone: "Caldas", names: ["Caldas de Reis", "Catoira", "Pontecesures", "Portas", "Valga"] },
    { zone: "O Baixo Miño", names: ["A Guarda", "O Rosal", "Tomiño", "Tui"] },
    { zone: "O Condado", names: ["Arbo", "Crecente", "Mondariz", "Mondariz-Balneario", "As Neves", "Salceda de Caselas", "Salvaterra de Miño"] },
    { zone: "A Paradanta", names: ["A Cañiza", "Covelo"] },
    { zone: "O Ribeiro", names: ["A Arnoia", "Arnoia", "Beade", "Carballeda de Avia", "Castrelo de Miño", "Cenlle", "Cortegada", "Leiro", "Melón", "Ribadavia"] },
    { zone: "Santiago", names: ["Ames", "Boqueixón", "Brión", "Santiago de Compostela", "Teo", "Val do Dubra", "Vedra"] },
    { zone: "Terra de Lemos", names: ["Bóveda", "Monforte de Lemos", "Pantón", "A Pobra do Brollón", "O Saviñao", "Sober"] },
    { zone: "Ourense", names: ["Ourense", "Barbadás", "Toén", "Coles", "Pereiro de Aguiar", "San Cibrao das Viñas"] },
    { zone: "Allariz-Maceda", names: ["Allariz", "Maceda"] },
    { zone: "A Limia", names: ["Xinzo de Limia"] },
    { zone: "Verín", names: ["Verín", "Monterrei"] },
    { zone: "Valdeorras", names: ["O Barco de Valdeorras", "A Rúa"] },
    { zone: "O Carballiño", names: ["O Carballiño", "Maside"] },
    { zone: "Celanova", names: ["Celanova"] },
    { zone: "A Coruña", names: ["A Coruña", "Arteixo", "Oleiros"] },
    { zone: "Ferrol", names: ["Ferrol", "Narón"] },
    { zone: "Lugo", names: ["Lugo", "Portomarín"] },
    { zone: "A Mariña", names: ["Viveiro", "Ribadeo", "Foz"] }
  ];
  var ZONE_ORDER = ["O Morrazo", "Vigo", "O Salnés", "Pontevedra", "O Baixo Miño", "O Condado", "O Ribeiro", "A Paradanta", "Santiago", "Terra de Lemos", "Caldas", "Ourense", "Allariz-Maceda", "A Limia", "Verín", "Valdeorras", "O Carballiño", "Celanova", "A Coruña", "Ferrol", "Lugo", "A Mariña", "Sin zona"];
  var lookup = {};
  function fold(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  }
  ZONES.forEach(function (item) {
    item.names.forEach(function (name) { lookup[fold(name)] = item.zone; });
  });
  function zoneFor(municipality) {
    return lookup[fold(municipality)] || "Sin zona";
  }
  function compareZones(a, b) {
    var ia = ZONE_ORDER.indexOf(a);
    var ib = ZONE_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  }
  function madridDate(date) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  }
  function plusDays(iso, days) {
    var parts = iso.split("-");
    var date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }
  function hasSeasonDates(row) {
    return Boolean(row.season_start && row.season_end);
  }
  function seasonLabelThisYear(row) {
    return String(row.season_label || "").indexOf("2026-27") !== -1;
  }
  function inSeason(row, today) {
    if (hasSeasonDates(row)) return row.season_start <= today && today <= row.season_end;
    if (row.opens_on && row.opens_on <= today) return true;
    return seasonLabelThisYear(row);
  }
  /* ===== «Abre pronto» = locales que abren hoy (horario semanal, festivos o
     apertura especial por fecha) + aperturas de temporada de hoy o próximas.
     No marca «abierto ahora» ni usa horas: solo mira qué días abre. ===== */
  var DAY_WORD = "(domingos?|lunes|martes|miercoles|jueves|viernes|sabados?)";
  var MONTH_WORD = "(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)";
  var DAY_NUM = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
  var MONTH_NUM = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };

  function foldText(value) {
    var text = String(value || "").toLowerCase();
    return text.normalize ? text.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : text;
  }
  function dayNum(word) {
    var key = word;
    if (key !== "lunes" && key !== "martes" && key !== "miercoles" && key !== "jueves" && key !== "viernes") key = key.replace(/s$/, "");
    return DAY_NUM[key];
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function isoOf(y, m, d) {
    var date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return "";
    return y + "-" + pad2(m) + "-" + pad2(d);
  }
  function isoPlus(iso, days) { return plusDays(iso, days); }
  function weekdayOfIso(iso) {
    var p = iso.split("-");
    return new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]))).getUTCDay();
  }
  function easterSunday(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return isoOf(y, month, day);
  }
  /* Festivos nacionales y de Galicia (sin festivos locales). */
  function isFestivo(iso) {
    var y = Number(iso.slice(0, 4));
    var easter = easterSunday(y);
    var fixed = ["01-01", "01-06", "05-01", "05-17", "07-25", "08-15", "10-12", "11-01", "12-06", "12-08", "12-25"];
    for (var i = 0; i < fixed.length; i++) if (iso === y + "-" + fixed[i]) return true;
    return iso === isoPlus(easter, -3) || iso === isoPlus(easter, -2);
  }
  function isVispera(iso) { return isFestivo(isoPlus(iso, 1)); }

  /* Estado de temporada para «Abre pronto»: cerrado | pendiente | abierto | futuro | terminado | desconocido */
  function seasonStateForSoon(row, today) {
    var label = foldText(row.season_label);
    if (label.indexOf("cerrado por esta temporada") !== -1) return "cerrado";
    if (label.indexOf("por confirmar") !== -1) return "pendiente";
    if (row.season_start && row.season_end) {
      if (row.season_start <= today && today <= row.season_end) return "abierto";
      return row.season_start > today ? "futuro" : "terminado";
    }
    if (row.opens_on) return row.opens_on <= today ? "abierto" : "futuro";
    var re = /\b(20\d{2})\s*-\s*(\d{2})\b/g, m;
    while ((m = re.exec(label))) {
      var y = Number(m[1]);
      if (Number(m[2]) !== (y + 1) % 100) continue;
      if (label.indexOf("abierto") !== -1 && y + "-12-01" <= today && today <= (y + 1) + "-07-31") return "abierto";
    }
    return "desconocido";
  }

  function clausesOf(note) {
    var text = foldText(note).replace(/\n/g, ". ");
    return text.split(/[.;|]/).map(function (c) { return c.trim(); }).filter(Boolean);
  }
  function weeklyFromNote(note) {
    var opens = {}, closed = {}, festivos = false, visperas = false;
    clausesOf(note).forEach(function (clause) {
      var cl = clause.replace(new RegExp(DAY_WORD + "\\s+\\d{1,2}\\s+de\\s+" + MONTH_WORD, "g"), " ");
      var isClosed = /\bcerrad[oa]s?\b/.test(cl);
      var target = isClosed ? closed : opens;
      if (cl.indexOf("todos los dias") !== -1 || cl.indexOf("de lunes a domingo") !== -1) {
        for (var k = 0; k < 7; k++) target[k] = true;
      }
      var ranges = [];
      var rangeRe = new RegExp("\\b(?:de\\s+)?" + DAY_WORD + "\\s+(?:a|al|hasta)\\s+" + DAY_WORD, "g");
      var m;
      while ((m = rangeRe.exec(cl))) {
        ranges.push([m.index, m.index + m[0].length]);
        var a = dayNum(m[1]), b = dayNum(m[2]), d = a;
        for (var guard = 0; guard < 7; guard++) {
          target[d] = true;
          if (d === b) break;
          d = (d + 1) % 7;
        }
      }
      var dayRe = new RegExp(DAY_WORD, "g");
      while ((m = dayRe.exec(cl))) {
        var inside = ranges.some(function (r) { return r[0] <= m.index && m.index < r[1]; });
        if (!inside) target[dayNum(m[1])] = true;
      }
      if (!isClosed) {
        if (/\bfestivos?\b/.test(cl)) festivos = true;
        if (/\bvisperas?\b/.test(cl)) visperas = true;
      }
    });
    Object.keys(closed).forEach(function (d) { delete opens[d]; });
    return { opens: opens, closed: closed, festivos: festivos, visperas: visperas };
  }
  function specialDatesFromNote(note, year) {
    var text = foldText(note);
    var opens = {}, closed = {};
    var re = new RegExp(DAY_WORD + "\\s+(\\d{1,2})\\s+de\\s+" + MONTH_WORD + "(?:\\s+de\\s+(\\d{4}))?", "g");
    var m;
    while ((m = re.exec(text))) {
      var yr = m[4] ? Number(m[4]) : year;
      var iso = isoOf(yr, MONTH_NUM[m[3]], Number(m[2]));
      if (!iso) continue;
      var start = Math.max(text.lastIndexOf(".", m.index), text.lastIndexOf(";", m.index)) + 1;
      var dot = text.indexOf(".", m.index + m[0].length), semi = text.indexOf(";", m.index + m[0].length);
      var end = text.length;
      if (dot !== -1) end = Math.min(end, dot);
      if (semi !== -1) end = Math.min(end, semi);
      var clause = text.slice(start, end);
      if (/cerrad/.test(clause)) closed[iso] = true; else opens[iso] = true;
    }
    return { opens: opens, closed: closed };
  }
  function structuredDays(row) {
    var out = {};
    (Array.isArray(row.hours) ? row.hours : []).forEach(function (slot) {
      if (slot && Array.isArray(slot.days)) slot.days.forEach(function (d) { if (typeof d === "number") out[d] = true; });
    });
    return out;
  }

  /** ¿Entra la ficha en «Abre pronto» el día `today` (AAAA-MM-DD, Madrid)? */
  function opensSoonToday(row, today) {
    var state = seasonStateForSoon(row, today);
    if (row.closed === true || state === "cerrado") return false;
    var stamp = String(row.today_status_on || "").slice(0, 10);
    if (row.today_status && stamp === today) {
      if (row.today_status === "cerrado") return false;
      if (row.today_status === "abierto" || row.today_status === "abrimos") return true;
    }
    if (state === "pendiente") return false;
    var limit = plusDays(today, 16);
    var cands = [row.opens_on, row.season_start];
    for (var i = 0; i < cands.length; i++) {
      if (cands[i] && today <= cands[i] && cands[i] <= limit) return true;
    }
    if (state !== "abierto") return false;
    var note = row.hours_note || "";
    var special = specialDatesFromNote(note, Number(today.slice(0, 4)));
    if (special.closed[today]) return false;
    if (special.opens[today]) return true;
    var weekly = weeklyFromNote(note);
    var days = weekly.opens;
    var extra = structuredDays(row);
    Object.keys(extra).forEach(function (d) { days[d] = true; });
    var wd = weekdayOfIso(today);
    if (weekly.closed[wd]) return false;
    if (days[wd]) return true;
    if (weekly.festivos && isFestivo(today)) return true;
    if (weekly.visperas && isVispera(today)) return true;
    return false;
  }

  function announcedOpen(row, today) {
    var next = row.opens_on && row.opens_on >= today ? row.opens_on : (row.season_start && row.season_start >= today ? row.season_start : "");
    if (!next) return "";
    return next > plusDays(today, 16) ? "" : next;
  }
  function minutesOf(value) {
    var parts = String(value || "").split(":");
    if (parts.length < 2) return null;
    var hours = Number(parts[0]);
    var mins = Number(parts[1]);
    if (!Number.isFinite(hours) || !Number.isFinite(mins)) return null;
    return hours * 60 + mins;
  }
  function slotOpen(slot, weekday, minutes) {
    if (!slot || !Array.isArray(slot.days) || slot.open == null || slot.close == null) return false;
    var open = minutesOf(slot.open);
    var close = minutesOf(slot.close);
    if (open == null || close == null) return false;
    if (close > open) return slot.days.indexOf(weekday) !== -1 && minutes >= open && minutes < close;
    if (slot.days.indexOf(weekday) !== -1 && minutes >= open) return true;
    return slot.days.indexOf((weekday + 6) % 7) !== -1 && minutes < close;
  }
  function openState(row, clock) {
    var stamp = String(row.today_status_on || "").slice(0, 10);
    if (row.today_status && stamp === clock.date) {
      if (row.today_status === "cerrado") return "shut";
      if (row.today_status === "abierto" || row.today_status === "abrimos") return "open";
    }
    if (row.closed === true) return "shut";
    var slots = Array.isArray(row.hours) ? row.hours : [];
    var usable = slots.some(function (slot) { return slot && Array.isArray(slot.days) && slot.open && slot.close; });
    if (!usable) return "unknown";
    if (row.opens_on && row.opens_on > clock.date) return "shut";
    if (row.season_start && row.season_end && !inSeason(row, clock.date)) return "shut";
    return slots.some(function (slot) { return slotOpen(slot, clock.weekday, clock.minutes); }) ? "open" : "shut";
  }
  function clockFrom(date) {
    var fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Madrid",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });
    var parts = {};
    fmt.formatToParts(date).forEach(function (part) { parts[part.type] = part.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
      date: parts.year + "-" + parts.month + "-" + parts.day,
      weekday: days[parts.weekday],
      minutes: Number(parts.hour) * 60 + Number(parts.minute)
    };
  }
  function priceLevel(row) {
    var level = Number(row.price_level);
    if (row.price_level == null || (level !== 1 && level !== 2 && level !== 3)) return null;
    return level;
  }
  function ratingKnown(row) {
    return Number(row.review_count) > 0;
  }
  function distanceKm(a, b) {
    if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return Infinity;
    var lat = (b.lat - a.lat) * Math.PI / 180;
    var lng = (b.lng - a.lng) * Math.PI / 180;
    var p1 = a.lat * Math.PI / 180;
    var p2 = b.lat * Math.PI / 180;
    var h = Math.sin(lat / 2) * Math.sin(lat / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(lng / 2) * Math.sin(lng / 2);
    return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function list(value) {
    return Array.isArray(value) ? value : [];
  }
  function baseMatch(row, filters, clock, origin) {
    if (filters.province !== "all" && row.province !== filters.province) return false;
    if (filters.zone !== "all" && zoneFor(row.municipality) !== filters.zone) return false;
    if (filters.wine !== "all" && list(row.wine_types).indexOf(filters.wine) === -1) return false;
    if (filters.food !== "all" && list(row.food).indexOf(filters.food) === -1) return false;
    if (filters.opensSoon && !opensSoonToday(row, clock.date)) return false;
    if (filters.radiusKm != null && origin && distanceKm(origin, row) > filters.radiusKm) return false;
    var text = String(filters.text || "").trim().toLowerCase();
    if (!text) return true;
    var hay = [row.name, row.municipality, row.comarca, zoneFor(row.municipality), row.province, row.address]
      .concat(list(row.wine_types), list(row.food)).join(" ").toLowerCase();
    return hay.indexOf(text) !== -1;
  }
  function verdict(row, filters, clock, origin) {
    if (!baseMatch(row, filters, clock, origin)) return "out";
    var unknown = false;
    if (filters.maxPrice) {
      var level = priceLevel(row);
      if (level == null) unknown = true;
      else if (level > filters.maxPrice) return "reject";
    }
    if (filters.minRating) {
      if (!ratingKnown(row)) unknown = true;
      else if (Number(row.rating) < filters.minRating) return "reject";
    }
    if (filters.openNow) {
      var state = openState(row, clock);
      if (state === "unknown") unknown = true;
      else if (state !== "open") return "reject";
    }
    if (filters.inSeason) {
      if (!hasSeasonDates(row) && !(row.opens_on && row.opens_on <= clock.date) && !seasonLabelThisYear(row)) unknown = true;
      else if (!inSeason(row, clock.date)) return "reject";
    }
    return unknown ? "unknown" : "match";
  }
  function outcome(rows, filters, clock, origin) {
    var matched = [];
    var unknown = 0;
    var rejected = 0;
    rows.forEach(function (row) {
      var kind = verdict(row, filters, clock, origin);
      if (kind === "match") matched.push(row);
      else if (kind === "unknown") unknown += 1;
      else if (kind === "reject") rejected += 1;
    });
    var gap = [];
    if (filters.maxPrice) gap.push("price");
    if (filters.minRating) gap.push("rating");
    if (filters.openNow) gap.push("hours");
    if (filters.inSeason) gap.push("season");
    var code = "ok";
    if (!matched.length) {
      var ourenseMissing = filters.province === "Ourense" && rows.every(function (row) { return row.province !== "Ourense"; });
      if (ourenseMissing) code = "ourense";
      else if (unknown > 0 && rejected === 0) code = "missing";
      else if (unknown > 0) code = "emptyKnown";
      else code = "empty";
    } else if (unknown > 0) code = "partial";
    return { rows: matched, code: code, unknown: unknown, rejected: rejected, gap: gap };
  }
  function coverage(rows, clock) {
    return {
      price: rows.some(function (row) { return priceLevel(row) != null; }),
      rating: rows.some(ratingKnown),
      openNow: rows.some(function (row) { return openState(row, clock) !== "unknown"; }),
      season: rows.some(function (row) { return row.season_start && row.season_end; }),
      pending: false
    };
  }
  function sortRecommended(rows) {
    var counts = {};
    rows.forEach(function (row) { counts[row.province] = (counts[row.province] || 0) + 1; });
    var fixed = ["Pontevedra", "A Coruña", "Ourense", "Lugo"];
    function rank(province) {
      if (province === "Pontevedra") return -100000;
      return -((counts[province] || 0) * 100) + (fixed.indexOf(province) < 0 ? 50 : fixed.indexOf(province));
    }
    return rows.slice().sort(function (a, b) {
      var byProvince = rank(a.province) - rank(b.province);
      if (byProvince) return byProvince;
      var byRating = Number(b.rating || 0) - Number(a.rating || 0);
      if (byRating) return byRating;
      var byCount = Number(b.review_count || 0) - Number(a.review_count || 0);
      if (byCount) return byCount;
      return String(a.name).localeCompare(String(b.name), "es");
    });
  }
  function sortDistance(rows, origin) {
    return rows.slice().sort(function (a, b) {
      var da = distanceKm(origin, a);
      var db = distanceKm(origin, b);
      if (da !== db) return da - db;
      return String(a.name).localeCompare(String(b.name), "es");
    });
  }
  function zonesIn(rows) {
    var seen = {};
    rows.forEach(function (row) { seen[zoneFor(row.municipality)] = true; });
    return Object.keys(seen).sort(compareZones);
  }
  global.RecunchosFiltros = {
    PROVINCES: ["A Coruña", "Lugo", "Ourense", "Pontevedra"],
    WINES: ["albariño", "ribeiro", "mencía", "godello", "treixadura", "condado"],
    FOODS: ["empanada", "polbo", "queixo", "chourizo", "raxo", "pementos", "tortilla", "caldo"],
    RADIUS: [5, 10, 25, 50],
    PONTEVEDRA: { lat: 42.431, lng: -8.6446, label: "Pontevedra" },
    zoneFor: zoneFor,
    madridDate: madridDate,
    matches: function (row, filters, today, origin) {
      var clock = typeof today === "string" ? { date: today, weekday: 0, minutes: 0 } : today;
      return verdict(row, filters, clock, origin) === "match";
    },
    outcome: outcome,
    coverage: coverage,
    openState: openState,
    opensSoonToday: opensSoonToday,
    clockFrom: clockFrom,
    sortRecommended: sortRecommended,
    sortDistance: sortDistance,
    zonesIn: zonesIn,
    distanceKm: distanceKm,
    blank: function () {
      return { text: "", province: "all", zone: "all", wine: "all", food: "all", maxPrice: null, minRating: null, openNow: false, opensSoon: false, inSeason: false, radiusKm: null };
    }
  };
})(window);
