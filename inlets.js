// Screening-level inlet candidates on a terrain graph. Not hydraulic design.
export function suggestInlets(r,{minDepth=.005,minArea=50,spacing=15,maxCount=100}={}){
 if(![minDepth,minArea,spacing,maxCount].every(Number.isFinite)||minDepth<0||minArea<0||spacing<0||maxCount<1)throw Error('Ugyldige slukparametere');
 const n=r.vertices.length,adj=Array.from({length:n},()=>[]),seen=new Uint8Array(n),wet=new Uint8Array(n),candidates=[];
 for(const f of r.faces){for(let k=0;k<3;k++){const a=f[k],b=f[(k+1)%3];if(a!==b){adj[a].push(b);adj[b].push(a)}}}
 for(let i=0;i<n;i++)wet[i]=Number.isFinite(r.depth[i])&&r.depth[i]>0&&r.depth[i]>=minDepth;
 for(let i=0;i<n;i++){if(!wet[i]||seen[i])continue;const stack=[i];seen[i]=1;let best=i,maxDepth=0;
 while(stack.length){const u=stack.pop();maxDepth=Math.max(maxDepth,r.depth[u]);if(r.vertices[u][1]<r.vertices[best][1]||(r.vertices[u][1]===r.vertices[best][1]&&r.acc[u]>r.acc[best]))best=u;
 for(const v of adj[u])if(wet[v]&&!seen[v]){seen[v]=1;stack.push(v)}}
 candidates.push({node:best,kind:'Lavpunkt',depth:maxDepth,area:r.acc[best],q:r.q[best]});
 }
 // Boundary nodes may be model seams, not real outlets; mark as provisional.
 for(let i=0;i<n;i++){if(!r.boundary[i]||!Number.isFinite(r.depth[i])||r.acc[i]<minArea)continue;
 if(adj[i].some(j=>r.boundary[j]&&(r.acc[j]>r.acc[i]||(r.acc[j]===r.acc[i]&&j<i))))continue;
 candidates.push({node:i,kind:'Kant / utløp',depth:0,area:r.acc[i],q:r.q[i]});
 }
 candidates.sort((a,b)=>(b.kind==='Lavpunkt')-(a.kind==='Lavpunkt')||b.depth-a.depth||b.area-a.area||a.node-b.node);
 const result=[];for(const c of candidates){const p=r.vertices[c.node];if(result.some(s=>s.kind===c.kind&&Math.hypot(p[0]-s.x,p[2]-s.z)<spacing))continue;result.push({...c,x:p[0],y:p[1],z:p[2],id:'SL-'+String(result.length+1).padStart(2,'0')});if(result.length>=maxCount)break}
 return result;
}
