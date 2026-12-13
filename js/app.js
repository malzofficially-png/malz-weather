'use strict';
let current;
async function request(url,signal){
  const result=await fetch(url,{signal});
  if(!result.ok)throw Error('Could not fetch weather');
  return result.json();
}
function summary(c){
  return c===0?'Clear':c<4?'Cloudy':c<49?'Fog':c<58?'Drizzle':c<68?'Rain':c<78?'Snow':c<83?'Showers':c<87?'Snow showers':'Thunderstorms';
}
function symbol(c){
  if(!c)return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M12 7a5 5 0 1 0 .1 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M18 18l1.5 1.5 M5 19l1.5-1.5 M18 6l1.5-1.5"/></svg>';
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 16a4 4 0 1 1 1-8 6 6 0 0 1 12 1 3.5 3.5 0 0 1 0 7z'+(c>48?' M8 18l-2 4 M13 18l-2 4 M18 18l-2 4':'')+'"/></svg>';
}
async function run(task){
  current?.abort();
  const controller=current=new AbortController();
  const timer=setTimeout(()=>controller.abort(),14000);
  $('state').hidden=false;$('state').textContent='Loading weather…';$('forecast').hidden=true;
  try{await task(controller.signal);}
  catch{if(controller===current)$('state').textContent='Weather unavailable. Check the connection and try again.';}
  finally{clearTimeout(timer);}
}
let unit = read('unit', 'C') === 'F' ? 'F' : 'C';
let report;

function temperature(value) {
  if (!Number.isFinite(value)) return '—';
  return Math.round(unit === 'F' ? value * 9 / 5 + 32 : value) + '°';
}

function renderReport() {
  $('celsius').setAttribute('aria-pressed', String(unit === 'C'));
  $('fahrenheit').setAttribute('aria-pressed', String(unit === 'F'));
  if (!report) return;

  const { current: now, daily } = report;
  const degrees = temperature(now.temperature_2m);
  $('temp').textContent = degrees === '—' ? degrees : degrees + unit;
  $('condition').textContent = Number.isFinite(now.weather_code) ? summary(now.weather_code) : 'Unavailable';
  const metric = (value, suffix) => Number.isFinite(value) ? value + suffix : '—';
  $('details').innerHTML = '<p>Humidity · ' + metric(now.relative_humidity_2m, '%') + '</p>' +
    '<p>Wind · ' + metric(now.wind_speed_10m, ' km/h') + '</p>' +
    '<small>Updated ' + escapeText(now.time.replace('T', ' ')) + '</small>';

  $('days').innerHTML = daily.time.map((date, i) => {
    const weekday = new Date(date + 'T12:00').toLocaleDateString('en', { weekday: 'short' });
    const code = daily.weather_code[i];
    const condition = Number.isFinite(code) ? symbol(code) + '<small>' + summary(code) + '</small>' : '<small>Unavailable</small>';
    const high = temperature(daily.temperature_2m_max[i]);
    const low = temperature(daily.temperature_2m_min[i]);
    return '<div class="card stack"><strong>' + weekday + '</strong>' + condition +
      '<span>' + high + ' / ' + low + '</span></div>';
  }).join('');
}

function changeUnit(next) {
  unit = next;
  save('unit', unit);
  renderReport();
}

$('celsius').onclick = () => changeUnit('C');
$('fahrenheit').onclick = () => changeUnit('F');

async function forecast(city, signal) {
  const query = new URLSearchParams({
    latitude: city.latitude, longitude: city.longitude,
    current: 'temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m',
    daily: 'temperature_2m_min,temperature_2m_max,weather_code',
    timezone: 'auto', forecast_days: 7
  });
  const data = await request('https://api.open-meteo.com/v1/forecast?' + query, signal);
  if (signal.aborted) return;
  report = data;
  $('place').textContent = [city.name, city.country || city.country_code].filter(Boolean).join(' · ');
  renderReport();
  $('state').hidden = true;
  $('forecast').hidden = false;
  reveal(document.querySelectorAll('#days .card'));
}

$('search').onsubmit=e=>{
  e.preventDefault();$('places').replaceChildren();
  run(async signal=>{
    const {results}=await request('https://geocoding-api.open-meteo.com/v1/search?count=4&name='+encodeURIComponent($('city').value.trim()),signal);
    if (signal.aborted) return;
    if(!results?.length){$('state').textContent='No city found. Try a different spelling.';return;}
    for(const city of results){
      const btn=document.createElement('button');
      btn.textContent=[city.name,city.admin1,city.country_code].filter(Boolean).join(', ');
      btn.onclick=()=>run(s=>forecast(city,s));
      $('places').append(btn);
    }
    await forecast(results[0],signal);
  });
};
