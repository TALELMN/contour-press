import {test} from 'node:test';
import assert from 'node:assert/strict';
import {terrain,forms} from '../site/terrain.js';
import {trace,contours} from '../site/contours.js';
import {settings,defaults} from '../site/settings.js';
import {plate} from '../site/plate.js';

test('seeded fields are deterministic and change with seed',()=>{
  const a=terrain(defaults);
  assert.deepEqual(a,terrain(defaults));
  assert.notDeepEqual(a,terrain({...defaults,seed:123}));
});

test('all landforms normalize their peak and close their shoreline',()=>{
  for(const form of Object.keys(forms)){
    const field=terrain({...defaults,form});
    assert.equal(Math.min(...field.values),0);
    assert.equal(Math.max(...field.values),1);
    for(const layer of contours(field,24)){
      assert.ok(layer.paths.length>0);
      assert.ok(layer.paths.every(p=>p.closed && p.points.length>=4));
    }
  }
});

test('a single peak gives one closed interpolated diamond',()=>{
  const paths=trace({width:3,height:3,values:[0,0,0,0,1,0,0,0,0]},.5);
  assert.equal(paths.length,1);
  assert.equal(paths[0].closed,true);
  assert.deepEqual(paths[0].points.sort(),[[0,-.5],[-.5,0],[.5,0],[0,.5]].sort());
});

test('contours that reach the field boundary are not joined across the gap',()=>{
  const paths=trace({width:3,height:3,values:[0,1,2,0,1,2,0,1,2]},.5);
  assert.equal(paths.length,1);
  assert.equal(paths[0].closed,false);
  assert.equal(paths[0].points.length,3);
  assert.ok(paths[0].points.every(([x])=>x===-.5));
});

test('alternating cells follow the bilinear determinant in either orientation',()=>{
  const connections=values=>trace({width:2,height:2,values},0)
    .map(({points})=>points.map(([x,y])=>x===1?'R':x===-1?'L':y===1?'B':'T').sort().join(''))
    .sort();
  assert.deepEqual(connections([2,-1,-1,2]),['BL','RT']);
  assert.deepEqual(connections([-2,1,1,-2]),['BL','RT']);
  assert.deepEqual(connections([1,-2,-2,1]),['BR','LT']);
  assert.deepEqual(connections([1,-1,-1,1]),['BL','RT']);
});

test('shared URLs round-trip and out-of-range input stays bounded',()=>{
  assert.deepEqual(settings(new URLSearchParams(defaults)),defaults);
  assert.deepEqual(settings('form=no&view=<svg>&seed=NaN&palette=invalid'),defaults);
  assert.equal(settings('levels=0').levels,12);
  assert.equal(settings('roughness=9999').roughness,100);
});

test('standalone SVG carries settings and stays on the page in both views',()=>{
  for(const form of Object.keys(forms)){
    const state={...defaults,form,seed:3,elevation:100,roughness:100,levels:15};
    const layers=contours(terrain(state),state.levels);
    for(const view of ['relief','plan']){
      const {xml,lineCount}=plate(layers,{...state,view});
      assert.equal(JSON.parse(xml.match(/<metadata>(.*?)<\/metadata>/)[1]).view,view);
      assert.doesNotMatch(xml,/NaN|Infinity|<script|href=/);
      assert.equal(lineCount,(xml.match(/Z/g)||[]).length);
      for(const [,x,y] of xml.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)){
        assert.ok(+x>=0 && +x<=1200 && +y>=0 && +y<=880);
      }
    }
  }
});
