const API_KEY = 'rc_live_efcce545f1dd45d497be1275200ef49c';
const BASE = 'https://api.restcountries.com/countries/v5';
const HEADERS = { 'Authorization': 'Bearer ' + API_KEY };

let allCountries = [];

/* ---------------- HELPERS ---------------- */

function getName(c) { return c.names?.common ?? ''; }
function getFlag(c) { return c.flag?.url_png ?? c.flag?.url_svg ?? ''; }
function getCode(c) { return c.codes?.alpha_3 ?? ''; }
function getMapUrl(c) { return c.maps?.google ?? ''; }

function getCurrency(c) {
  return c.currencies?.length ? c.currencies.map(x => x.name).join(', ') : 'N/A';
}

function getNativeName(c) {
  const native = c.names?.native;
  if (!native) return 'N/A';
  return Object.values(native)[0]?.common ?? 'N/A';
}

function getCapital(c) {
  return c.capitals?.[0]?.name ?? 'N/A';
}

function getLanguages(c) {
  return c.languages?.length ? c.languages.map(x => x.name).join(', ') : 'N/A';
}

function getCallingCode(c) {
  return c.calling_codes?.length ? '+' + c.calling_codes[0] : 'N/A';
}

function getArea(c) {
  const km = c.area?.kilometers ?? c.area;
  return km ? Number(km).toLocaleString() + ' Km²' : 'N/A';
}

function getTimezones(c) {
  return c.timezones?.join(', ') ?? 'N/A';
}

function getBorders(c) {
  return c.borders ?? [];
}

function formatDateTime() {
  return new Date().toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).replace(',', '');
}

/* ---------------- FETCH ---------------- */

async function fetchAllCountries() {
  const limit = 100;
  let offset = 0;
  let all = [];

  const first = await fetch(`${BASE}?limit=${limit}&offset=${offset}`, { headers: HEADERS });
  const firstJson = await first.json();

  const firstObjects = firstJson.data?.objects ?? firstJson.data ?? firstJson;
  all = all.concat(Array.isArray(firstObjects) ? firstObjects : []);

  const total = firstJson.data?.meta?.total ?? all.length;
  offset += limit;

  const pages = [];

  while (offset < total) {
    pages.push(
      fetch(`${BASE}?limit=${limit}&offset=${offset}`, { headers: HEADERS })
        .then(r => r.json())
        .then(j => j.data?.objects ?? j.data ?? j)
    );
    offset += limit;
  }

  const rest = await Promise.all(pages);
  rest.forEach(page => {
    if (Array.isArray(page)) all = all.concat(page);
  });

  return all;
}

/* ---------------- INIT ---------------- */

async function init() {
  try {
    allCountries = (await fetchAllCountries())
      .sort((a, b) => getName(a).localeCompare(getName(b)));

    renderCountries(allCountries);
  } catch (e) {
    document.getElementById('countryList').innerHTML =
      `<div class="error">Failed to load countries: ${e.message}</div>`;
  }
}

/* ---------------- LIST ---------------- */

function renderCountries(countries) {
  const container = document.getElementById('countryList');

  if (!countries.length) {
    container.innerHTML = '<div class="no-results">No countries found.</div>';
    return;
  }

  const dt = formatDateTime();

  container.innerHTML = countries.map(c => {
    const name = getName(c);
    const code = getCode(c);
    const mapUrl = getMapUrl(c);

    return `
      <div class="country-card">
        <img class="flag" src="${getFlag(c)}" alt="${name}" />
        <div class="card-info">
          <h2>${name}</h2>
          <p>Currency: ${getCurrency(c)}</p>
          <p>Current date and time: ${dt}</p>

          <div class="card-actions">
            ${mapUrl ? `<a class="btn" href="${mapUrl}" target="_blank">Show Map</a>` : ''}
            ${code ? `<button class="btn" onclick="showDetail('${code}')">Detail</button>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function filterCountries() {
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  renderCountries(
    q ? allCountries.filter(c => getName(c).toLowerCase().includes(q)) : allCountries
  );
}

/* ---------------- VIEW SWITCH ---------------- */

function showList() {
  document.getElementById('detailView').style.display = 'none';
  document.getElementById('listView').style.display = 'block';
  document.title = 'Countries';
}

/* ---------------- DETAIL ---------------- */

async function showDetail(code) {
  document.getElementById('listView').style.display = 'none';
  document.getElementById('detailView').style.display = 'block';
  document.getElementById('detailContent').innerHTML = '<div class="loading">Loading...</div>';

  try {
    let country = allCountries.find(c =>
      getCode(c).toUpperCase() === code.toUpperCase()
    );

    if (!country) {
      const res = await fetch(`${BASE}?q=${code}&limit=10`, { headers: HEADERS });
      const json = await res.json();
      const objects = json.data?.objects ?? json.data ?? json;
      const arr = Array.isArray(objects) ? objects : [objects];

      country = arr.find(c => getCode(c).toUpperCase() === code.toUpperCase());
    }

    const name = getName(country);
    document.title = name + ' — Detail';

    const borders = getBorders(country);

    let neighboursHTML = '<p class="no-neighbours">No neighbouring countries.</p>';

    if (borders.length) {
      const neighbours = borders
        .map(b => allCountries.find(c => getCode(c).toUpperCase() === b.toUpperCase()))
        .filter(Boolean);

      if (neighbours.length) {
        neighboursHTML =
          `<div class="neighbours-grid">
            ${neighbours.map(n => `
              <div class="neighbour-card" onclick="showDetail('${getCode(n)}')">
                <img src="${getFlag(n)}" />
                <p>${getName(n)}</p>
              </div>
            `).join('')}
          </div>`;
      }
    }

    document.getElementById('detailContent').innerHTML = `
      <h1>${name}</h1>
      <div class="detail-top">
        <div class="flag-wrap">
          <img src="${getFlag(country)}" />
        </div>

        <div class="detail-info">
          <p><span class="label">Native Name:</span> ${getNativeName(country)}</p>
          <p><span class="label">Capital:</span> ${getCapital(country)}</p>
          <p><span class="label">Population:</span> ${(country.population ?? 0).toLocaleString()}</p>
          <p><span class="label">Region:</span> ${country.region ?? 'N/A'}</p>
          <p><span class="label">Sub-region:</span> ${country.subregion ?? 'N/A'}</p>
          <p><span class="label">Area:</span> ${getArea(country)}</p>
          <p><span class="label">Calling Code:</span> ${getCallingCode(country)}</p>
          <p><span class="label">Languages:</span> ${getLanguages(country)}</p>
          <p><span class="label">Currencies:</span> ${getCurrency(country)}</p>
          <p><span class="label">Timezones:</span> ${getTimezones(country)}</p>
        </div>
      </div>

      <div class="neighbours-section">
        <h2>Neighbour Countries</h2>
        ${neighboursHTML}
      </div>
    `;

  } catch (e) {
    document.getElementById('detailContent').innerHTML =
      `<div class="error">Failed to load: ${e.message}</div>`;
  }
}

init();