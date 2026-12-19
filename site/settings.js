import { forms } from './terrain.js';

export const palettes = {
  ember: ['Vermilion', '#191b1b', '#dc4523', '#faf7eb'],
  moss: ['Alpine', '#153b32', '#9baf4c', '#f6f5e9'],
  tide: ['Cobalt', '#183b78', '#d09c44', '#f7f6eb'],
  ink: ['Graphite', '#181818', '#a4a29a', '#f7f5eb'],
  night: ['Nightfall', '#f2eee0', '#e46842', '#1f2224'],
};

export const defaults = Object.freeze({
  form:'ridge', seed:1847, view:'relief', roughness:61, levels:52, elevation:84, palette:'ember',
});
export const ranges = {seed:[1,999999], roughness:[0,100], levels:[12,84], elevation:[10,100]};
const choices = {form:Object.keys(forms), view:['plan','relief'], palette:Object.keys(palettes)};

export function settings(query) {
  const params = new URLSearchParams(query);
  const next = {...defaults};
  for (const [name, options] of Object.entries(choices)) {
    if (options.includes(params.get(name))) next[name] = params.get(name);
  }
  for (const [name, [low,high]] of Object.entries(ranges)) {
    const value = params.get(name);
    if (value !== null && /^\d{1,6}$/.test(value)) next[name] = Math.min(high,Math.max(low,Number(value)));
  }
  return next;
}
