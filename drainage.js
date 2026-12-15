// Approximate terrain drainage on a welded triangle graph. Open mesh edges are outlets.
// Coordinates are viewer-local metres, Y up. No rainfall or hydraulic time model.
export function drainage(position,tolerance=0.001,options={}){
 const n=position.length/9;if(!Number.isInteger(n)||!n)throw Error('Ingen trekanter');
 if(n>750000)throw Error('For mange trekanter for denne prototypen. Velg et mindre område.');
 const vertices=[],map=new Map(),faces=[],edges=new Map(),adj=[],area=[];let degenerate=0,nonManifold=0;
 function vertex(i){const x=position[i],y=position[i+1],z=position[i+2],key=[x,y,z].map(v=>Math.round(v/tolerance)).join(',');if(map.has(key))return map.get(key);const k=vertices.length;map.set(key,k);vertices.push([x,y,z]);adj.push([]);area.push(0);return k}
 function edge(a,b){if(a===b)return;const k=a<b?a+':'+b:b+':'+a;const e=edges.get(k);if(e)e.count++;else{edges.set(k,{a,b,count:1});adj[a].push(b);adj[b].push(a)}}
 for(let i=0;i<position.length;i+=9){const a=vertex(i),b=vertex(i+3),c=vertex(i+6);faces.push([a,b,c]);if(a===b||b===c||a===c){degenerate++;continue;}edge(a,b);edge(b,c);edge(c,a);const p=vertices[a],q=vertices[b],r=vertices[c];const ar=Math.abs((q[0]-p[0])*(r[2]-p[2])-(q[2]-p[2])*(r[0]-p[0]))/2;for(const k of [a,b,c])area[k]+=ar/3}
 const N=vertices.length,filled=new Float64Array(N).fill(Infinity),parent=new Int32Array(N).fill(-1),boundary=new Uint8Array(N),heap=[],order=[],acc=Float64Array.from(area);
 function push(i){let k=heap.length;heap.push(i);while(k){const p=(k-1)>>1;if(filled[heap[p]]<=filled[i])break;heap[k]=heap[p];k=p}heap[k]=i}
 function pop(){const out=heap[0],last=heap.pop();if(heap.length){let k=0;while(k*2+1<heap.length){let j=k*2+1;if(j+1<heap.length&&filled[heap[j+1]]<filled[heap[j]])j++;if(filled[last]<=filled[heap[j]])break;heap[k]=heap[j];k=j}heap[k]=last}return out}
 for(const e of edges.values())if(e.count===1){boundary[e.a]=boundary[e.b]=1}else if(e.count>2)nonManifold++;
 for(let i=0;i<N;i++)if(boundary[i]){filled[i]=vertices[i][1];push(i)}
 while(heap.length){const u=pop();order.push(u);for(const v of adj[u])if(!Number.isFinite(filled[v])){filled[v]=Math.max(vertices[v][1],filled[u]);parent[v]=u;push(v)}}
 const rank=new Int32Array(N).fill(-1);order.forEach((v,i)=>rank[v]=i);
 const routes=new Array(N), exponent=1.1;
 for(let k=order.length-1;k>=0;k--){const u=order[k];if(boundary[u])continue;
 const links=[];let sum=0;for(const v of adj[u]){if(rank[v]<0||rank[v]>=rank[u])continue;const dz=filled[u]-filled[v],dist=Math.hypot(vertices[u][0]-vertices[v][0],vertices[u][2]-vertices[v][2]);if(dz>1e-9&&dist>1e-9){const w=Math.pow(dz/dist,exponent);links.push([v,w]);sum+=w}}
 if(!links.length&&parent[u]>=0){links.push([parent[u],1]);sum=1}
 if(sum){routes[u]=links.map(([v,w])=>[v,w/sum]);for(const [v,w] of routes[u])acc[v]+=acc[u]*w;parent[u]=links.reduce((a,b)=>a[1]>=b[1]?a:b)[0]}
 }
 const rainfall=Number(options.rainfall??20),duration=Number(options.duration??30),coefficient=Number(options.coefficient??0.9);
 if(!Number.isFinite(rainfall)||rainfall<0||!Number.isFinite(duration)||duration<=0||!Number.isFinite(coefficient)||coefficient<0||coefficient>1)throw Error('Ugyldig nedbørsscenario.');
 const q=Float64Array.from(acc,a=>rainfall*coefficient*a/3600);
 const totalArea=area.reduce((a,b)=>a+b,0),outletArea=acc.reduce((a,b,i)=>a+(boundary[i]?b:0),0);
 const rainVolume=totalArea*rainfall*duration/60*coefficient/1000;
 const outlets=order.filter(i=>boundary[i]).sort((a,b)=>acc[b]-acc[a]).slice(0,20);
 const depth=Float64Array.from(vertices,(v,i)=>Number.isFinite(filled[i])?Math.max(0,filled[i]-v[1]):NaN);
 let maxDepth=0,maxAcc=0,unknown=0,wetArea=0,volume=0;for(let i=0;i<N;i++){if(!Number.isFinite(depth[i])){unknown++;continue}maxDepth=Math.max(maxDepth,depth[i]);maxAcc=Math.max(maxAcc,acc[i]);if(depth[i]>.005)wetArea+=area[i];volume+=depth[i]*area[i]}
 return {vertices,faces,parent,depth,acc,boundary,maxDepth,maxAcc,unknown,wetArea,volume,q,totalArea,outletArea,rainVolume,outlets,degenerate,nonManifold,rainfall,duration,coefficient};
}
