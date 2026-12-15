// Approximate terrain drainage on a welded triangle graph. Open mesh edges are outlets.
// Coordinates are viewer-local metres, Y up. No rainfall or hydraulic time model.
export function drainage(position,tolerance=0.001){
 const n=position.length/9;if(!Number.isInteger(n)||!n)throw Error('Ingen trekanter');
 if(n>750000)throw Error('For mange trekanter for denne prototypen. Velg et mindre område.');
 const vertices=[],map=new Map(),faces=[],edges=new Map(),adj=[],area=[];
 function vertex(i){const x=position[i],y=position[i+1],z=position[i+2],key=[x,y,z].map(v=>Math.round(v/tolerance)).join(',');if(map.has(key))return map.get(key);const k=vertices.length;map.set(key,k);vertices.push([x,y,z]);adj.push([]);area.push(0);return k}
 function edge(a,b){if(a===b)return;const k=a<b?a+':'+b:b+':'+a;const e=edges.get(k);if(e)e.count++;else{edges.set(k,{a,b,count:1});adj[a].push(b);adj[b].push(a)}}
 for(let i=0;i<position.length;i+=9){const a=vertex(i),b=vertex(i+3),c=vertex(i+6);faces.push([a,b,c]);if(a===b||b===c||a===c)continue;edge(a,b);edge(b,c);edge(c,a);const p=vertices[a],q=vertices[b],r=vertices[c];const ar=Math.abs((q[0]-p[0])*(r[2]-p[2])-(q[2]-p[2])*(r[0]-p[0]))/2;for(const k of [a,b,c])area[k]+=ar/3}
 const N=vertices.length,filled=new Float64Array(N).fill(Infinity),parent=new Int32Array(N).fill(-1),boundary=new Uint8Array(N),heap=[],order=[],acc=Float64Array.from(area);
 function push(i){let k=heap.length;heap.push(i);while(k){const p=(k-1)>>1;if(filled[heap[p]]<=filled[i])break;heap[k]=heap[p];k=p}heap[k]=i}
 function pop(){const out=heap[0],last=heap.pop();if(heap.length){let k=0;while(k*2+1<heap.length){let j=k*2+1;if(j+1<heap.length&&filled[heap[j+1]]<filled[heap[j]])j++;if(filled[last]<=filled[heap[j]])break;heap[k]=heap[j];k=j}heap[k]=last}return out}
 for(const e of edges.values())if(e.count===1){boundary[e.a]=boundary[e.b]=1}
 for(let i=0;i<N;i++)if(boundary[i]){filled[i]=vertices[i][1];push(i)}
 while(heap.length){const u=pop();order.push(u);for(const v of adj[u])if(!Number.isFinite(filled[v])){filled[v]=Math.max(vertices[v][1],filled[u]);parent[v]=u;push(v)}}
 for(let k=order.length-1;k>=0;k--){const u=order[k];if(parent[u]>=0)acc[parent[u]]+=acc[u]}
 const depth=Float64Array.from(vertices,(v,i)=>Number.isFinite(filled[i])?Math.max(0,filled[i]-v[1]):NaN);
 let maxDepth=0,maxAcc=0,unknown=0,wetArea=0,volume=0;for(let i=0;i<N;i++){if(!Number.isFinite(depth[i])){unknown++;continue}maxDepth=Math.max(maxDepth,depth[i]);maxAcc=Math.max(maxAcc,acc[i]);if(depth[i]>.005)wetArea+=area[i];volume+=depth[i]*area[i]}
 return {vertices,faces,parent,depth,acc,boundary,maxDepth,maxAcc,unknown,wetArea,volume};
}
