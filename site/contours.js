// Each edge has a unique integer address (twice its start index + axis).
// Shared edges meet by identity, without rounding or comparing float positions.
export function trace({width:w,height:h,values}, level) {
  const nodes = new Map();
  function node(edge) {
    let item = nodes.get(edge);
    if (!item) {
      const p = edge >> 1, vertical = edge & 1;
      const t = (level-values[p])/(values[p+(vertical?w:1)]-values[p]);
      item = {
        point:[(p%w + (vertical?0:t))*2/(w-1)-1, (Math.floor(p/w) + (vertical?t:0))*2/(h-1)-1],
        adjacent:[],
      };
      nodes.set(edge,item);
    }
    return item;
  }
  function connect(a,b) {
    node(a).adjacent.push(b);
    node(b).adjacent.push(a);
  }
  for (let y=0; y<h-1; y++) for (let x=0; x<w-1; x++) {
    const i = y*w+x;
    const a = values[i]-level, b = values[i+1]-level;
    const c = values[i+w+1]-level, d = values[i+w]-level;
    const code = (a>=0?1:0) | (b>=0?2:0) | (c>=0?4:0) | (d>=0?8:0);
    const top = 2*i, right = 2*i+3, bottom = 2*(i+w), left = 2*i+1;
    switch(code) {
      case 1: case 14: connect(left,top); break;
      case 2: case 13: connect(top,right); break;
      case 3: case 12: connect(left,right); break;
      case 4: case 11: connect(bottom,right); break;
      case 6: case 9: connect(top,bottom); break;
      case 7: case 8: connect(left,bottom); break;
      case 5: case 10:
        // The asymptotic decider evaluates the bilinear saddle in an
        // alternating-sign cell. Exact ties always follow the same diagonal.
        if (a*c >= b*d) {
          connect(top,right); connect(bottom,left);
        } else {
          connect(left,top); connect(right,bottom);
        }
    }
  }

  const paths = [];
  function walk(first) {
    let edge = first;
    const points = [];
    do {
      const current = nodes.get(edge);
      nodes.delete(edge);
      points.push(current.point);
      edge = current.adjacent.find(id=>nodes.has(id) || (id===first && points.length>2));
    } while (edge !== undefined && edge !== first);
    paths.push({points, closed: edge === first});
  }
  // Also support external fields whose contours reach the boundary.
  for (const [edge,item] of nodes) if (item.adjacent.length===1) walk(edge);
  for (const edge of nodes.keys()) walk(edge);
  return paths;
}

export function contours(field, count) {
  return Array.from({length:count},(_,i)=>{
    const level = (i+.5)/count;
    return {level, paths:trace(field,level)};
  });
}
