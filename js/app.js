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
function forecast(city,signal){
  return request('https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({
    latitude:city.latitude, longitude:city.longitude, current:'temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m',
    daily:'temperature_2m_min,temperature_2m_max,weather_code', timezone:'auto',forecast_days:7
  }),signal).then(({current:w,daily:d})=>{
    $('place').textContent=city.name+' · '+(city.country||city.country_code);
    $('temp').textContent=Math.round(w.temperature_2m)+'°C';
    $('condition').textContent=summary(w.weather_code);
    $('details').innerHTML='<p>Humidity · '+Number(w.relative_humidity_2m)+'%</p><p>Wind · '+Number(w.wind_speed_10m)+' km/h</p><small>Updated '+escapeText(w.time.replace('T',' '))+'</small>';
    $('days').innerHTML=d.time.map((day,i)=>'<div class="card stack"><strong>'+new Date(day+'T12:00').toLocaleDateString('en',{weekday:'short'})+'</strong>'+symbol(d.weather_code[i])+'<small>'+summary(d.weather_code[i])+'</small><span>'+Math.round(d.temperature_2m_max[i])+'° / '+Math.round(d.temperature_2m_min[i])+'°</span></div>').join('');
    $('state').hidden=true;$('forecast').hidden=false;reveal(document.querySelectorAll('#days .card'));
  });
}
$('search').onsubmit=e=>{
  e.preventDefault();$('places').replaceChildren();
  run(async signal=>{
    const {results}=await request('https://geocoding-api.open-meteo.com/v1/search?count=4&name='+encodeURIComponent($('city').value.trim()),signal);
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
