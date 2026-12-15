'use strict';
const $=id=>document.getElementById(id), status=t=>$('status').textContent=t, BASE='https://app.connect.trimble.com/tc/api/2.0';
let host,project,token,regional,models=[],folders=new Map(),busy=false,pendingPermission=false,prepared=null,resume=false;
const unwrap=x=>x?.data??x, list=x=>Array.isArray(x)?x:x?.items??x?.data?.items??x?.data??x?.results??[];
const tokenValue=x=>{x=unwrap(x);return typeof x==='string'&&x.split('.').length===3?x:x?.accessToken||x?.access_token||null};
const idOf=x=>String(x?.id??x?.fileId??x?.folderId??''), isFolder=x=>String(x?.type??x?.objectType??x?.itemType??'').toLowerCase()==='folder'||x?.isFolder===true, isIFC=x=>typeof x?.name==='string'&&/\.ifc$/i.test(x.name);
function options(el,entries){el.replaceChildren();for(const [v,t] of entries){const o=document.createElement('option');o.value=v;o.textContent=t;el.append(o)}}
function lock(v){busy=v;for(const id of ['source','refresh','permission','folder','model'])$(id).disabled=v;$('open').disabled=v||!models[Number($('model').value)]||$('model').value===''}
function show(items){prepared=null;$('open').textContent='Åpne valgt modell i HeatMap';models=items.filter(x=>isIFC(x)&&idOf(x));options($('model'),[['','Velg IFC-modell'],...models.map((m,i)=>[String(i),m.name+(m.versionNumber?' · v'+m.versionNumber:'')])]);if(models.length===1)$('model').value='0';lock(busy)}
async function get(base,path){if(!token)throw Error('Gi tilgang til prosjektfiler først.');const u=new URL(base+path);if(u.protocol!=='https:'||!/(^|\.)connect\.trimble\.com$/.test(u.hostname))throw Error('Ugyldig API-server');const r=await fetch(u,{headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',cache:'no-store'});if(!r.ok)throw Error('Trimble API HTTP '+r.status);return r.json()}
async function region(){if(regional)return regional;let candidates=[];try{const d=await get(BASE,'/regions');for(const x of (Array.isArray(d)?d:d.regions??d.items??[])){if(x.origin)candidates.push(new URL(x.origin).origin+'/tc/api/2.0')}}catch{}candidates.push('https://app21.connect.trimble.com/tc/api/2.0',BASE,'https://app22.connect.trimble.com/tc/api/2.0');for(const b of new Set(candidates)){try{const p=unwrap(await get(b,'/projects/'+encodeURIComponent(project.id)));if(p.id===project.id)return regional=b}catch{}}throw Error('Fant ikke prosjektets API-region eller tilgang.')}
async function browse(id){const b=await region(), raw=await get(b,'/folders/'+encodeURIComponent(id)+'/items');const items=Array.isArray(raw?.files)&&Array.isArray(raw?.folders)?[...raw.folders.map(x=>({...x,type:'folder'})),...raw.files]:list(raw);if(!Array.isArray(items))throw Error('Ukjent mappesvar');for(const x of items.filter(isFolder)){const k=idOf(x);if(k&&!folders.has(k))folders.set(k,(folders.get(id)||'')+' / '+x.name)}options($('folder'),[...folders.entries()]);$('folder').value=id;show(items.filter(x=>!isFolder(x)));status(models.length+' IFC-filer i valgt mappe.')}
async function refresh(){if(busy)return;lock(true);show([]);try{if(!host)throw Error('Åpne HeatMap Road inne i Trimble Connect.');$('folderbox').hidden=$('source').value!=='project';if($('source').value==='viewer'){show(await host.viewer.getModels('loaded'));status(models.length+' lastede IFC-modeller. Åpne ønsket modell i 3D først.')}else{const b=await region(),p=unwrap(await get(b,'/projects/'+encodeURIComponent(project.id)));const root=String(p.rootId??p.rootFolderId??p.rootFolder?.id??'');if(!root)throw Error('Prosjektets rotmappe mangler');folders=new Map([[root,'Prosjektrot']]);await browse(root)}}catch(e){status(e.message+' – prøv prosjektmapper hvis 3D-listen er utilgjengelig.')}finally{lock(false)}}
async function permission(){if(busy||!host)return;pendingPermission=true;try{const r=await host.extension.requestPermission('accesstoken');const t=tokenValue(r);if(t){token=t;pendingPermission=false;status('Tilgang godkjent.');if(resume){resume=false;await prepare()}else await refresh()}else if(unwrap(r)==='denied'){pendingPermission=false;status('Tilgang avslått.')}else status('Godkjenn tilgang i Trimble Connect.')}catch(e){pendingPermission=false;status(e.message)}}
async function validBlob(blob){return blob instanceof Blob&&/ISO-10303-21/i.test(await blob.slice(0,256).text())}
async function fileFor(m,source){
 if(!token)throw Error('Tilgang til original IFC krever samtykke.');
 const b=await region(),version=m.versionId??m.fileVersionId??'',id=String(m.fileId??m.id??'');
 if(!id)throw Error('Fil-ID mangler.');
 const d=await get(b,'/files/fs/'+encodeURIComponent(id)+'/downloadurl'+(version?'?versionId='+encodeURIComponent(version):''));
 const url=typeof d==='string'?d:d.url??d.downloadUrl??d.downloadURL??d.data?.url??d.data?.downloadUrl;
 if(!url||new URL(url).protocol!=='https:')throw Error('API returnerte ingen gyldig filadresse.');
 const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
 if(!r.ok)throw Error('IFC-henting feilet: HTTP '+r.status);
 const blob=await r.blob();if(!await validBlob(blob))throw Error('Filen er ikke original IFC STEP.');
 return blob;
}
async function prepare(){
 if(busy||$('model').value==='')return;
 const m=models[Number($('model').value)],source=$('source').value;if(!m)return;
 if(!token){resume=true;status('Godkjenn tilgang til original IFC.');await permission();return}
 lock(true);prepared=null;status('Henter original IFC: '+m.name+' …');
 try{const blob=await fileFor(m,source);prepared={blob,name:m.name};$('open').textContent='Vis HeatMap – IFC klar';status(m.name+' · '+(blob.size/1048576).toFixed(1)+' MB hentet. Klikk Vis HeatMap. Ingen lokal fil nødvendig.');}
 catch(e){status('Kunne ikke hente original IFC: '+e.message+'. Prøv prosjektmapper eller forny tilgang.');}
 finally{lock(false)}
}
function launch(){
 if(!prepared)return;const {blob,name}=prepared,id=crypto.randomUUID(),origin=location.origin,url='./analysis.html?v=0.1.5&transfer='+encodeURIComponent(id);
 let target=window.open(url,'_blank'),frame=null,attempts=0,timer,done=false;
 const mount=()=>{frame=document.createElement('iframe');frame.src=url;frame.title='HeatMap Road analyse';frame.style.cssText='width:100%;height:85vh;border:0;background:white';$('embedded').replaceChildren(frame);target=frame.contentWindow;attempts=0;};
 if(!target)mount();
 lock(true);status('Overfører '+name+' til analyse…');
 const finish=()=>{done=true;clearInterval(timer);window.removeEventListener('message',receive);lock(false)};
 const receive=e=>{if(e.origin!==origin||e.source!==target||e.data?.id!==id)return;if(e.data.type==='heatmap-received'){status('IFC overført: '+name);finish()}};
 window.addEventListener('message',receive);
 timer=setInterval(()=>{if(done)return;attempts++;if(attempts>20&&!frame){try{target.close()}catch{}mount();status('Popup svarte ikke. Åpner integrert analyse etter behov.');}else if(attempts>60){status('Analysevindu svarte ikke. IFC er fortsatt klar; prøv igjen.');finish();return}try{target.postMessage({type:'heatmap-file',id,name,file:blob},origin)}catch{}},500);
}
$('open').onclick=()=>prepared?launch():prepare();
$('model').onchange=()=>{prepared=null;resume=false;$('open').textContent='Åpne valgt modell i HeatMap';lock(busy)};$('source').onchange=()=>{show([]);$('folderbox').hidden=$('source').value!=='project';status('Klikk Hent modeller.');};$('refresh').onclick=refresh;$('permission').onclick=permission;$('folder').onchange=async()=>{if(busy)return;lock(true);show([]);try{await browse($('folder').value)}catch(e){status(e.message)}finally{lock(false)}};
(async()=>{if(parent===window||!window.TrimbleConnectWorkspace)return;try{host=await TrimbleConnectWorkspace.connect(parent,(event,args)=>{if(event==='extension.accessToken'){const t=tokenValue(args);if(t){token=t;if(pendingPermission&&!busy){pendingPermission=false;if(resume){resume=false;prepare()}else refresh()}}}},10000);project=await host.project.getProject();$('project').textContent='Prosjekt: '+(project.name||project.id);status('Tilkoblet. Velg modellkilde.');try{const t=tokenValue(await host.extension.getPermission('accesstoken'));if(t)token=t}catch{}if(typeof host.ui?.setMenu==='function'){try{await host.ui.setMenu({title:'HeatMap Road',icon:'https://trekasb.github.io/HeatMap_Road/icon.svg',command:'heatmap'})}catch{}}}catch(e){status('Tilkobling feilet: '+e.message)}})();