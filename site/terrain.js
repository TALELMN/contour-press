// The random field is sampled by coordinate. Changing the sample grid leaves
// the mountains in place and only affects how precisely we trace their slopes.
function lattice(x, y, seed) {
  let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77) ^ seed;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
}

const fade = t => t * t * (3 - 2 * t);
const mix = (a,b,t) => a + (b-a)*t;
function noise(x,y,seed) {
  const i = Math.floor(x), j = Math.floor(y);
  const u = fade(x-i), v = fade(y-j);
  return mix(
    mix(lattice(i,j,seed), lattice(i+1,j,seed), u),
    mix(lattice(i,j+1,seed), lattice(i+1,j+1,seed), u), v,
  );
}

// Rotate successive octaves to limit alignment with the sampling lattice.
function fractal(x,y,seed,decay) {
  let value = 0, amplitude = 1;
  for (let k = 0; k < 6; k++) {
    value += noise(x,y,seed+k) * amplitude;
    [x,y] = [1.61*x-1.21*y,1.21*x+1.61*y];
    amplitude *= decay;
  }
  return value;
}

const hill = (x,y) => Math.exp(-x*x - y*y);
export const forms = {
  ridge: {
    name:'Folded ridge',
    elevation: (x,y) => {
      const r = y + .09 - .15*Math.sin(5*x);
      return .59*hill(x/.82,r/.34) + .56*hill((x+.23)/.28,(y+.13)/.38)
        + .52*hill((x-.43)/.26,(y-.13)/.43) + .28*hill((x+.53)/.24,(y-.43)/.2);
    },
  },
  caldera: {
    name:'Caldera',
    elevation: (x,y) => .74*hill((Math.hypot(x*1.1,y)-.48)/.2,0) + .35*hill((x+.24)/.37,(y+.4)/.33),
  },
  islands: {
    name:'Archipelago',
    elevation: (x,y) => hill((x+.42)/.24,(y+.27)/.35) + .74*hill((x-.51)/.26,(y+.31)/.19)
      + .82*hill((x-.22)/.35,(y-.38)/.21) + .5*hill((x+.53)/.17,(y-.56)/.17) - .15,
  },
  dunes: {
    name:'Long dunes',
    elevation: (x,y) => (.58 + .38*Math.cos(12*x+5*y+1.6*Math.sin(4*y)))*hill(x*1.1,y*1.2),
  },
  saddle: {
    name:'Twin summits',
    elevation: (x,y) => hill((x+.45)/.34,(y+.1)/.45) + .94*hill((x-.3)/.3,(y-.1)/.56),
  },
};

export function terrain({seed, form, roughness}, width=201, height=151) {
  const values = new Float64Array(width*height);
  const base = forms[form].elevation;
  let max = 0;
  const rough = roughness / 100;
  // A closed shoreline keeps each isoline suitable for filling or plotting.
  for (let j=1; j<height-1; j++) for (let i=1; i<width-1; i++) {
    const x = i*2/(width-1)-1, y = j*2/(height-1)-1;
    const mask = fade(Math.min(1, 3.5*(1-x*x), 3.3*(1-y*y)));
    const u = x + rough*.28*noise(3*x,2*y,seed+17);
    const v = y + rough*.24*noise(3*x,3*y,seed+34);
    const z = base(u,v);
    const variation = fractal(u*4,v*3,seed,.29+.22*rough);
    const value = mask * Math.max(0,.035+z+(.11+.32*Math.max(0,z))*rough*variation);
    values[j*width+i] = value;
    max = Math.max(max, value);
  }
  for (let i=0; i<values.length; i++) values[i] /= max;
  return {width, height, values};
}
