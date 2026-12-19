import { forms } from './terrain.js';
import { palettes } from './settings.js';

export const width = 1200, height = 880;
const fixed = n => Math.round(n*10)/10;

// A single SVG supplies both the preview and the two export formats.
export function plate(layers, state) {
  const {form,seed,palette,levels,elevation,view} = state;
  const [,ink,red,paper] = palettes[palette];
  const relief = view === 'relief';
  const name = forms[form].name;
  // Work out the tallest exaggeration that keeps the entire print inside its
  // registration marks, even if the highest summit lies on the far edge.
  let rise = 400;
  if (relief) {
    for (const {level,paths} of layers) {
      for (const {points} of paths) for (const [x,y] of points) {
        rise = Math.min(rise,(490 + x*74 + y*139 - 76)/level);
      }
    }
  }

  let lineCount = 0;
  const drawings = layers.map(({level,paths},i) => {
    const data = paths.map(({points,closed})=>{
      if (!closed || points.length < 4) return '';
      let pen = '', lastX, lastY;
      for (const [x,y] of points) {
        const u = fixed(relief ? 600 + x*389 - y*156 : 600+x*531);
        const v = fixed(relief ? 490 + x*74 + y*139 - level*elevation*rise/100 : 386+y*315);
        if (pen && Math.abs(lastX-u)+Math.abs(lastY-v)<.35) continue;
        pen += (pen?'L':'M') + u + ' ' + v;
        lastX = u; lastY = v;
      }
      lineCount++;
      return pen+'Z';
    }).join('');
    if (!data) return '';
    const major = i%5===0;
    const color = !relief && major ? red : ink;
    const weight = major ? 2.35 : 1.38;
    return '<path d="'+data+'" stroke="'+color+'" stroke-width="'+weight+'"/>';
  }).join('\n');

  const guides = [];
  for (const x of [55,1145]) for (const y of [54,718]) {
    guides.push('M'+(x-10)+' '+y+'h20M'+x+' '+(y-10)+'v20');
  }
  for(let i=1;i<50;i++){
    const x = fixed(55+1090*i/50);
    const size = i%5===0 ? 12 : 5;
    guides.push('M'+x+' 54v'+size+'M'+x+' 718v-'+size);
  }
  for(let i=1;i<30;i++) {
    const y = fixed(54+664*i/30);
    const size = i%5===0?12:5;
    guides.push('M55 '+y+'h'+size+'M1145 '+y+'h-'+size);
  }

  const sun = relief ? '<circle cx="869" cy="264" r="138" fill="'+red+'"/>' : '';
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="plateTitle">
  <title id="plateTitle">${name}, ${view} projection, seed ${seed}</title>
  <metadata>${JSON.stringify(state)}</metadata>
  <rect width="1200" height="880" fill="${paper}"/>
  <path d="${guides.join('')}" stroke="${ink}" opacity=".72" fill="none" stroke-width="1.4"/>
  ${sun}
  <g fill="${paper}" fill-rule="evenodd" stroke-linejoin="round" stroke-linecap="round">
  ${drawings}
  </g>
  <path d="M55 755H1145" stroke="${ink}" stroke-width="1.5"/>
  <g fill="${ink}">
    <text x="52" y="831" font-family="Arial,Helvetica,sans-serif" font-weight="bold" font-size="58" letter-spacing="-2.5">${name}</text>
    <g text-anchor="end" font-family="monospace" font-size="19">
      <text x="1145" y="799" letter-spacing="1.2">CONTOUR PRESS  /  ${relief?'OBLIQUE':'PLAN'}</text>
      <text x="1145" y="830">Seed ${seed}  ·  ${levels} levels</text>
    </g>
  </g>
</svg>`;
  return {xml,lineCount};
}
