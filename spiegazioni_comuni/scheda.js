/* Spiegazioni complete del modello congelato. Nessun punteggio viene modificato. */
(function(root){
 'use strict';
 const PATH='spiegazioni_comuni/',cache=new Map(),encoder=new TextEncoder();
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=(v,d=1)=>Number(v).toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d});
 const signed=(v,d=2)=>{const a=Math.abs(v),digits=d===2&&a>1e-8&&a<.005?Math.min(8,Math.ceil(-Math.log10(a))+1):d;return (v<0?'−':v>0?'+':'')+num(a,digits);};
 const EPS=1e-8;
 let generation=0,current=null;
 function json(path){
  if(!cache.has(path))cache.set(path,fetch(PATH+path,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('Dati delle spiegazioni non disponibili');return r.json();}).catch(e=>{cache.delete(path);throw e;}));
  return cache.get(path);
 }
 function bucket(k){let h=2166136261;for(const b of encoder.encode(k))h=Math.imul(h^b,16777619)>>>0;return h%64;}
 const SHORT={
  anticipazioni_su_entrate:'Scoperto di tesoreria',tasso_riscossione:'Incasso dei tributi',dipendenza_trasferimenti:'Dipendenza dai trasferimenti',
  rigidita_personale:'Peso del personale',rigidita_strutturale:'Spese difficili da ridurre',incidenza_interessi:'Peso degli interessi',
  ris_amm_norm:'Risultato totale del rendiconto',disavanzo:'Risultato totale negativo',fcde_su_residui:'Copertura dei crediti incerti',
  indice_indebitamento:'Debiti sul patrimonio attivo',ris_eco_norm:'Risultato economico',variaz_pop_5a:'Variazione degli abitanti',tasso_over65:'Popolazione con almeno 65 anni',
  din_var3_riscoss:'Come cambiano gli incassi',din_var1_anticip:'Come cambia lo scoperto',din_var3_indeb:'Come cambia il peso dei debiti',
  din_disav_3a:'Risultato totale negativo persistente',din_riscoss_incalo:'Anni con riscossione in calo',cassa_min_su_pag:'Liquidità minima disponibile',
  anni_da_scioglimento:'Tempo dallo scioglimento per mafia',ifc_decile:'Fragilità del territorio',ifc_tasso_occupaz:'Persone che lavorano',
  pdi_smalt_deb_comm_es:'Pagamenti dei debiti dell’anno',pdi_smalt_deb_comm_prec:'Pagamenti dei debiti precedenti',pdi_itp:'Tempi di pagamento',pdi_ha_dfb:'Debiti fuori bilancio dichiarati',
  irpef_reddito_medio_rel:'Reddito medio dichiarato',irpef_quota_imponibile:'Quota di reddito imponibile',irpef_contrib_su_pop:'Contribuenti sulla popolazione',
  pdi_1_1:'P1 · Spese rigide',pdi_2_8:'P2 · Incassi rispetto alle previsioni',pdi_3_2:'P3 · Anticipazioni chiuse sulla carta',pdi_10_3:'P4 · Peso dei debiti finanziari',
  pdi_12_4:'P5 · Disavanzo da recuperare',pdi_dfb_riconosciuti:'P6 · Debiti fuori bilancio finanziati',pdi_dfb_p7:'P7 · Debiti da riconoscere o finanziare',
  pdi_dfb_in_riconoscimento:'P7 · Debiti in riconoscimento',pdi_dfb_da_finanziare:'P7 · Debiti da finanziare',p8_cap_riscossione:'P8 · Capacità di incasso complessiva',
  pdi_8_4:'Formazione di nuovi crediti correnti',pdi_8_1:'Formazione di nuovi debiti correnti',pdi_6_3:'Interessi per ritardi nei pagamenti',
  pdi_5_1:'Servizi affidati all’esterno',pdi_3_1:'Utilizzo medio dello scoperto',pdi_12_3:'Disavanzo rispetto al patrimonio',pdi_11_3:'Quota accantonata nel risultato',
  pdi_7_7:'Investimenti finanziati a debito',pdi_14_1:'Uso delle risorse pluriennali',crisi_rieq_attivo:'Procedura di riequilibrio',crisi_dec_diss_foto:'Vicinanza di un dissesto precedente',
  fondo_contenzioso_su_entrate:'Accantonamenti per contenziosi',fondo_perdite_partecipate_su_entrate:'Accantonamenti per società partecipate'
 };
 function format(v,cat){
  if(v==null||!Number.isFinite(v))return 'Non disponibile';
  switch(cat.formato){
   case 'si_no':return v>=.5?'Sì':'No';
   case 'conteggio':return num(v,0)+' su 3';
   case 'classe':return 'Decile '+num(v,0)+' su 10';
   case 'anni':return cat.segnaposto!=null&&v===cat.segnaposto?'Nessuno registrato':num(v,0)+' anni';
   case 'giorni':return signed(v,0)+' giorni';
   case 'giorni_interi':return num(v,0)+' giorni';
   case 'mesi':return num(v)+' mesi';
   case 'multiplo':return num(v,2)+' volte la mediana';
   case 'indice01':return num(v,3)+' su 1';
   case 'differenza':return signed(v*100)+' punti percentuali';
   case 'punti':return signed(v)+' punti';
   case 'euro':return num(v,0)+' €';
   default:{const x=cat.formato==='percentuale'?v:v*100;return num(x,Math.abs(x)>0&&Math.abs(x)<.1?3:1)+'%';}
  }
 }
 function label(v){return Math.abs(v)<=EPS?'Effetto nullo':Math.abs(v)<.005?'Effetto molto piccolo':v>0?'Alza il punteggio':'Abbassa il punteggio';}
 function signClass(v){return v>EPS?'ew-up':v< -EPS?'ew-down':'ew-zero';}
 function short(cat){return SHORT[cat.id]||cat.nome;}
 function simple(u,ctx){
  const v=u.value,id=u.cat.id;
  if(u.missing)return 'Il valore manca: il calcolo usa un dato sostitutivo, non un’osservazione del comune.';
  if(u.partial){
   const j=u.parts.find(j=>!ctx.model.m.includes(j));
   const nome=ctx.schema.variabili[j].id==='pdi_dfb_in_riconoscimento'?'debiti in corso di riconoscimento':'debiti riconosciuti e da finanziare';
   return 'È nota solo la componente dei '+nome+'. L’altra componente manca: il totale P7 non è interamente osservato.';
  }
  if(id==='tasso_riscossione')return 'Su 100 euro di tributi accertati, ne incassa circa '+num(v*100,0)+' nell’anno.';
  if(id==='ifc_tasso_occupaz')return 'È la quota di residenti tra 20 e 64 anni che lavora. Descrive il territorio.';
  if(id==='fondo_contenzioso_su_entrate')return 'Risorse accantonate per possibili esiti sfavorevoli delle cause, rispetto alle entrate correnti.';
  if(id==='fondo_perdite_partecipate_su_entrate')return 'Risorse accantonate per possibili perdite delle società partecipate, rispetto alle entrate correnti.';
  if(id==='crisi_rieq_attivo')return v>=.5?'La ricostruzione registra una procedura aperta alla fine del '+ctx.year+'. La certezza dello stato è spiegata nella cronologia.':'Alla fine del '+ctx.year+' la ricostruzione non registra una procedura di riequilibrio aperta.';
  if(id==='anni_da_scioglimento'&&v===u.cat.segnaposto)return 'Nell’archivio usato dal modello non risulta uno scioglimento precedente per infiltrazioni mafiose.';
  if(id==='crisi_dec_diss_foto')return 'Ricorda un dissesto già dichiarato: il valore si riduce con il passare degli anni. Non è la probabilità di un nuovo dissesto.';
  if(id==='pdi_dfb_p7')return 'Debiti ancora da riconoscere o finanziare, rispetto alle entrate correnti. Il contributo riunisce le due componenti del modello.';
  return u.cat.definizione||'';
 }
 function reference(u,ctx){
  if(u.partial)return 'La quota nota non va interpretata come il totale completo di P7.';
  if(u.parts.length>1)return 'Le due componenti sono riunite nel saldo.';
  const j=u.parts[0],cat=u.cat;
  if(cat.formato==='si_no')return 'Presente nel '+num((ctx.meta.quote_si[j]||0)*100)+'% dei comuni con dato disponibile';
  if(cat.formato==='anni'&&cat.segnaposto!=null)return 'Il valore convenzionale '+cat.segnaposto+' significa “nessuno registrato”.';
  const med=ctx.meta.mediane_comuni[j];
  return med==null?'Confronto nazionale non disponibile':'Mediana dei comuni valutati: '+format(med,cat);
 }
 function warning(u,ctx){
  if(u.missing||u.partial)return '';
  const ind=typeof IND!=='undefined'?IND.find(i=>i.m===u.cat.id):null;
  const existing=root.SchedaContributi?.contrasto(u.cat.id,u.value,u.c,ind)||'';
  if(existing)return existing;
  if(u.cat.id==='din_riscoss_incalo'&&u.value===0&&u.c>EPS)return 'Non risultano cali conteggiati della riscossione, ma questo dato alza il calcolo. Il modello stima il suo peso insieme agli altri indicatori: il segno non dimostra che l’assenza di cali provochi una crisi.';
  return '';
 }
 function briefWarning(u,ctx){
  if(!warning(u,ctx))return '';
  if(u.cat.id==='pdi_3_2'&&u.value>0&&u.c<0)return 'Criticità di liquidità, anche se nel modello riduce il punteggio.';
  if(u.cat.id==='pdi_ha_dfb'&&u.value>0&&u.c<0)return 'La presenza di debiti resta da approfondire. Il contributo negativo è un effetto statistico.';
  if(u.cat.id==='din_riscoss_incalo'&&u.value===0&&u.c>0)return 'Nessun calo conteggiato, ma contributo positivo: va letto nel saldo dell’area.';
  return 'Effetto statistico da leggere insieme agli altri indicatori.';
 }
 function units(ctx,indices){
  const out=[],c=ctx.model.c;
  for(const j of indices){
   const cat=ctx.schema.variabili[j];
   out.push({cat,parts:[j],value:ctx.row.v[j],c:c[j],missing:ctx.model.m.includes(j),clipped:ctx.model.q.includes(j)});
  }
  const p7=out.filter(u=>['pdi_dfb_in_riconoscimento','pdi_dfb_da_finanziare'].includes(u.cat.id));
  if(p7.length===2){
   const rest=out.filter(u=>!p7.includes(u)),allMissing=p7.every(u=>u.missing),partial=p7.some(u=>u.missing)&&!allMissing;
   const v=partial?p7.find(u=>!u.missing).value:ctx.x.p7;
   rest.push({cat:{id:'pdi_dfb_p7',nome:'Debiti fuori bilancio da riconoscere o finanziare (P7)',formato:'percentuale',definizione:'Debiti in corso di riconoscimento o di finanziamento in rapporto alle entrate correnti.',formula:'indicatore 13.2 + indicatore 13.3, contando una sola volta gli importi duplicati',dettaglio_fonte:p7[0].cat.dettaglio_fonte},
    parts:p7.flatMap(u=>u.parts),value:v==null?null:v,c:p7.reduce((s,u)=>s+u.c,0),missing:allMissing,partial,clipped:p7.some(u=>u.clipped)});
   return rest.sort((a,b)=>Math.abs(b.c)-Math.abs(a.c));
  }
  return out.sort((a,b)=>Math.abs(b.c)-Math.abs(a.c));
 }
 function provenance(u,ctx){
  if(u.missing)return 'Dato mancante · sostituito nel calcolo';
  if(u.partial)return 'Dato '+ctx.meta.fonti_anno[u.parts.find(j=>!ctx.model.m.includes(j))][0]+': una componente osservata; una mancante, sostituita nel calcolo';
  const [year,note]=ctx.meta.fonti_anno[u.parts[0]];
  return 'Dato '+year+(year!==ctx.year?' · usato nella fotografia '+ctx.year:'')+(note?' · '+note:'');
 }
 function imputationNote(u,ctx){
  const missing=u.parts.filter(j=>ctx.model.m.includes(j));
  if(!missing.length)return '';
  const replacement=missing.reduce((s,j)=>s+ctx.model.c[j],0),observed=u.parts.filter(j=>!ctx.model.m.includes(j)).reduce((s,j)=>s+ctx.model.c[j],0);
  const text=u.partial
   ? '<b>Da dove viene '+signed(u.c)+'</b>: '+signed(observed)+' dalle componenti osservate e '+signed(replacement)+' da quella sostituita nel calcolo.'
   : '<b>Contributo da dati sostituiti:</b> '+signed(replacement)+'. Non è una misura osservata di questo comune.';
  return '<div class="ew-imputation-note"><p>'+text+'</p><details><summary>Perché anche un valore sostitutivo può incidere</summary><p>Non c’è una penalità automatica per un dato assente. Il modello lo sostituisce con la mediana dei dati usati per imparare, poi lo confronta con la media di quel campione e applica il peso stimato per la variabile. Per questo il contributo sostitutivo può essere positivo o negativo: non va letto come un problema effettivamente osservato.</p></details></div>';
 }
 function lawReference(u){
  if(u.cat.id!=='pdi_dfb_p7')return '';
  const threshold=.6,known=!u.missing&&u.value!=null&&Number.isFinite(u.value),above=known&&u.value>threshold;
  const percent=v=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:4}).format(v)+'%';
  let reading;
  if(!known)reading='Con le componenti mancanti, il superamento della soglia non è determinabile dai dati osservati. I valori sostitutivi usati dal modello non sono una verifica del parametro di legge.';
  else if(u.partial&&!above)reading='La quota nota ('+percent(u.value)+') non consente di stabilire se P7 superi la soglia: manca l’altra componente.';
  else if(u.partial)reading='La sola quota nota del '+percent(u.value)+' supera già la soglia'+(u.value/threshold>=2?': è circa '+new Intl.NumberFormat('it-IT',{maximumFractionDigits:1}).format(u.value/threshold)+' volte il riferimento.':'.');
  else if(above)reading='Il valore osservato del '+percent(u.value)+' supera la soglia'+(u.value/threshold>=2?': è circa '+new Intl.NumberFormat('it-IT',{maximumFractionDigits:1}).format(u.value/threshold)+' volte il riferimento.':'.');
  else reading='Il valore osservato del '+percent(u.value)+' non supera questa soglia.';
  return '<aside class="ew-law-reference'+(above?' ew-law-high':'')+'"><strong>Soglia P7: oltre lo 0,60% delle entrate correnti</strong><p>Oltre questa soglia, il parametro di legge risulta superato. Si considera la somma delle due componenti: debiti in riconoscimento e debiti riconosciuti da finanziare.</p><p><b>'+esc(reading)+'</b></p><small>Superare questo singolo parametro non significa automaticamente dissesto. <a href="https://dait.interno.gov.it/documenti/decreto_fl_28-12-2018.pdf#page=6" target="_blank" rel="noopener noreferrer">Riferimento ministeriale P7</a></small></aside>';
 }
 function detailsUnit(u,ctx){
  const cat=u.cat,fonte=cat.dettaglio_fonte||{},f=typeof fonte==='string'?fonte:fonte.nome||fonte.n||fonte.titolo||cat.fonte||'Fonte del catalogo';
  const note=root.SchedaContributi?.notaBreve(cat.note)||cat.note||'';
  let html='<div class="ew-definition"><p>'+esc(cat.nome)+'</p><dl><div><dt>Che cosa misura</dt><dd>'+esc(cat.definizione||simple(u,ctx))+'</dd></div><div><dt>Come si calcola</dt><dd>'+esc(cat.formula||'Vedi le componenti')+'</dd></div><div><dt>Fonte</dt><dd>'+esc(f)+'</dd></div><div><dt>Anno del dato</dt><dd>'+esc(provenance(u,ctx))+'</dd></div></dl>';
  if(note)html+='<p>'+esc(note)+'</p>';
  const w=warning(u,ctx);if(w)html+='<p class="ew-warning">'+esc(w)+'</p>';
  if(u.clipped)html+='<p class="ew-warning">Il valore supera il limite usato nel calcolo: il modello lo tratta al massimo come ±5 deviazioni standard. Il dato originale è quello riportato sopra.</p>';
  html+='<details class="ew-technical"><summary>Calcolo del contributo'+(u.parts.length>1?' e componenti':'')+'</summary><p>Scala interna del modello: i contributi non sono punti dell’indice su 100.</p><div class="ew-table-wrap"><table><thead><tr><th>Variabile</th><th>Dato usato</th><th>Valore standardizzato</th><th>Coefficiente</th><th>Contributo</th></tr></thead><tbody>';
  for(const j of u.parts){const v=ctx.row.v[j],used=v==null?ctx.hmeta.mediane[j]:v,z=Math.max(-5,Math.min(5,(used-ctx.hmeta.medie[j])/ctx.hmeta.scale[j]));
   html+='<tr><th scope="row">'+esc(ctx.schema.variabili[j].nome)+'</th><td>'+esc(format(used,ctx.schema.variabili[j]))+(v==null?' (sostituito)':'')+'</td><td>'+signed(z,4)+'</td><td>'+signed(ctx.hmeta.coefficienti[j],4)+'</td><td>'+signed(ctx.model.c[j],4)+'</td></tr>';
  }
  return html+'</tbody></table></div></details></div>';
 }
 function unitHtml(u,ctx,max){
  const w=warning(u,ctx),small=ctx.hmeta.variabili_non_apprese.some(j=>u.parts.includes(j));
  return '<article class="ew-variable '+signClass(u.c)+'" data-ew-variable="'+esc(u.cat.id)+'"><div class="ew-variable-head"><div><h5>'+esc(short(u.cat))+'</h5><p class="ew-variable-value">'+esc(u.missing?'Non disponibile':format(u.value,u.cat))+(u.partial?'<small class="ew-partial-label">Quota nota · dato parziale</small>':'')+'</p></div><span class="ew-effect">'+label(u.c)+'<b>'+signed(u.c)+'</b></span></div><div class="ew-mini-track" aria-hidden="true"><i style="width:'+Math.min(100,Math.abs(u.c)/max*100)+'%"></i></div><p class="ew-variable-meaning">'+esc(simple(u,ctx))+'</p>'+lawReference(u)+'<p class="ew-reference">'+esc(u.missing?'La mediana di addestramento sostituisce il dato assente.':reference(u,ctx))+'</p>'+imputationNote(u,ctx)+(small?'<p class="ew-provenance">Per almeno una componente non c’erano valori osservati nell’addestramento: coefficiente nullo.</p>':'')+(w?'<p class="ew-warning">'+esc(briefWarning(u,ctx))+' Apri la spiegazione.</p>':'')+'<details class="ew-variable-details"><summary>Significato, fonte e calcolo</summary>'+detailsUnit(u,ctx)+'</details></article>';
 }
 function areaHtml(area,index,ctx,max){
  const list=units(ctx,area.variabili),s=area.variabili.reduce((t,j)=>t+ctx.model.c[j],0),plus=area.variabili.reduce((t,j)=>t+Math.max(0,ctx.model.c[j]),0),minus=area.variabili.reduce((t,j)=>t+Math.min(0,ctx.model.c[j]),0),missing=area.variabili.filter(j=>ctx.model.m.includes(j)).length;
  const unitmax=Math.max(...list.map(u=>Math.abs(u.c)),1e-8),visible=list.slice(0,3),rest=list.slice(3);
  const descriptions={
   'Bilancio BDAP':'Bilancio, cassa, andamento degli indicatori e alcuni dati demografici.',
   'Accantonamenti a rischio':'Risorse accantonate per contenziosi e perdite delle partecipate. Possono segnalare rischi riconosciuti; accantonare non è di per sé cattiva gestione.',
   'Parametri di legge':'I nove indicatori contabili utilizzati per ricostruire gli otto parametri di legge. Le due componenti di P7 sono mostrate nel loro saldo.',
   'Storia delle crisi':'Situazione delle procedure alla fine dell’anno e vicinanza dei dissesti precedenti. Gli sviluppi successivi sono separati nella cronologia.',
   'Fragilità ISTAT':'Condizioni del territorio: fragilità comunale e occupazione. Non misurano direttamente la gestione finanziaria del comune.',
   'Redditi IRPEF':'Redditi dichiarati e base dei contribuenti. I singoli indicatori possono compensarsi perché descrivono aspetti vicini.',
   'Debiti commerciali':'Pagamento dei debiti verso i fornitori, tempi di pagamento e presenza di debiti fuori bilancio.'
  };
  const publicS=(ctx.hz==='t3'?ctx.x.sb3:ctx.x.sb)?.[index]??s;
  return '<details class="ew-area '+signClass(s)+'" data-ew-area="'+index+'"><summary><span class="ew-area-name">'+esc(area.nome)+'<small>'+area.variabili.length+(area.variabili.length===1?' variabile':' variabili')+(missing?' · '+missing+' con dato sostituito':'')+'</small></span><span class="ew-area-bar" aria-hidden="true"><i style="'+(s<0?'right:50%':'left:50%')+';width:'+Math.min(50,Math.abs(s)/max*50)+'%"></i></span><span class="ew-area-total"><b>'+signed(publicS)+'</b><small>'+label(s)+'</small></span><span class="ew-chevron" aria-hidden="true"></span></summary><div class="ew-area-body">'+(descriptions[area.id]?'<p class="ew-area-description">'+esc(descriptions[area.id])+'</p>':'')+'<p class="ew-area-reading">'+(plus>EPS&&minus< -EPS?'Le componenti che alzano il calcolo sommano <b>'+signed(plus)+'</b>; quelle che lo abbassano <b>'+signed(minus)+'</b>. Il saldo dell’area è <b>'+signed(publicS)+'</b>.':'Il contributo complessivo di quest’area è <b>'+signed(publicS)+'</b>.')+'</p>'+visible.map(u=>unitHtml(u,ctx,unitmax)).join('')+(rest.length?'<details class="ew-other-variables"><summary>Mostra anche le altre '+rest.length+' voci dell’area</summary>'+rest.map(u=>unitHtml(u,ctx,unitmax)).join('')+'</details>':'')+'</div></details>';
 }
 function causeSection(card){
  const source=Array.from(card.querySelectorAll('details')).find(d=>/^Cause e documenti de/.test(d.querySelector(':scope>summary')?.textContent||''));
  if(!source)return null;
  const section=document.createElement('section');section.className='ew-cause';
  const heading=source.querySelector('.cause-doc h4'),synthesis=heading?.nextElementSibling;
  const event=Array.from(source.children).filter(n=>n.tagName==='P').at(1)?.textContent||source.querySelector('summary').textContent;
  section.innerHTML='<div class="ew-section-head"><span class="ew-kicker">LA CRISI NEI DOCUMENTI</span><h3>Che cosa dicono gli atti</h3></div><p class="ew-doc-event">'+esc(event)+'</p>'+(heading?'<h4>'+esc(heading.textContent)+'</h4>':'')+(synthesis?.tagName==='P'?'<p class="ew-doc-preview">'+esc(synthesis.textContent)+'</p>':'<p>Gli atti sono associati a questo evento. La disponibilità della sintesi è indicata nei dettagli.</p>')+'<p class="ew-doc-note">Gli atti spiegano la crisi; i contributi sopra spiegano il punteggio del modello. Sono due letture distinte.</p>';
  source.classList.add('ew-doc-full');source.querySelector(':scope>summary').textContent='Leggi la spiegazione completa e le fonti';section.append(source);return section;
 }
 function overview(ctx){
  const areas=ctx.schema.aree.map((a,i)=>({...a,index:i,total:a.variabili.reduce((s,j)=>s+ctx.model.c[j],0)})).sort((a,b)=>Math.abs(b.total)-Math.abs(a.total));
  const pos=areas.filter(a=>a.total>EPS).sort((a,b)=>b.total-a.total),neg=areas.filter(a=>a.total< -EPS).sort((a,b)=>a.total-b.total);
  const dominant=areas[0],other=dominant.total>=0?neg[0]:pos[0];
  const dominantList=(dominant.total>=0?pos:neg).slice(0,2).map(a=>'<strong>'+esc(a.nome)+'</strong>').join(' e ');
  let sentence=dominant?'A incidere maggiormente '+(dominant.total>=0?'verso l’alto sono':'verso il basso sono')+' le aree '+dominantList+'.':'';
  if(other&&Math.abs(other.total)>=Math.abs(dominant.total)*.25)sentence+=' L’area <strong>'+esc(other.nome)+'</strong> compensa in parte questa spinta.';
  const picked=areas.map(a=>({a,u:units(ctx,a.variabili).find(u=>!u.missing&&!u.partial&&Math.abs(u.c)>EPS)})).filter(x=>x.u).sort((a,b)=>Math.abs(b.u.c)-Math.abs(a.u.c)).slice(0,3);
  const cards=picked.map(({a,u})=>'<article class="ew-key '+signClass(u.c)+'"><p class="ew-key-area">'+esc(a.nome)+'</p><h4>'+esc(short(u.cat))+'</h4><strong class="ew-key-value">'+esc(format(u.value,u.cat))+'</strong><span class="ew-effect">'+label(u.c)+'</span><p>'+esc(simple(u,ctx))+'</p>'+(warning(u,ctx)?'<p class="ew-key-warning"><b>Da interpretare</b> '+esc(briefWarning(u,ctx))+'</p>':'')+(u.clipped?'<p class="ew-key-limit">Valore oltre il limite usato nel calcolo. Il dettaglio dell’area spiega come viene trattato.</p>':'')+'<button type="button" data-ew-open="'+a.index+'">Apri i dati dell’area</button></article>').join('');
  const sum=ctx.model.c.reduce((s,v)=>s+v,0),logit=ctx.hmeta.intercetta+sum;
  return '<div class="ew-section-head"><span class="ew-kicker">LA LETTURA DEL MODELLO</span><h3>Perché questo punteggio?</h3><span class="ew-period">Dati '+ctx.year+' · dissesti nel '+(ctx.hz==='t3'?(ctx.year+1)+'–'+(ctx.year+3):ctx.year+1)+'</span></div><p class="ew-sentence">'+sentence+'</p><div class="ew-keys">'+cards+'</div><p class="ew-caption">Tre dati osservati, scelti tra le aree con i contributi individuali maggiori. Il segno indica l’effetto nel calcolo, non un giudizio sulla salute dei conti.</p>'+(ctx.model.m.length?'<p class="ew-missing-note">'+ctx.model.m.length+(ctx.model.m.length===1?' variabile su 51 ha un dato mancante, sostituito nel calcolo. È segnalata nella rispettiva area.':' variabili su 51 hanno un dato mancante, sostituito nel calcolo. Sono segnalate nelle rispettive aree.')+'</p>':'')+'<details class="ew-all-areas"><summary><span>Da quali dati nasce ogni macrofattore<small>9 aree · tutte le 51 variabili · apri un’area per vedere le componenti</small></span><span class="ew-chevron" aria-hidden="true"></span></summary><div class="ew-areas-inner"><p class="ew-scale-note">Barre a destra: alzano il calcolo. Barre a sinistra: lo abbassano. Il saldo può nascondere componenti che si compensano.</p>'+areas.map(a=>areaHtml(a,a.index,ctx,Math.max(...areas.map(x=>Math.abs(x.total)),EPS))).join('')+'<details class="ew-reconstruction"><summary>Come leggere i numeri e verificare la somma</summary><p>I contributi sono espressi sulla <b>scala interna del modello</b>. Non sono percentuali, euro o punti dell’indice 0–100. Il loro valore assoluto permette di confrontare le spinte nella stessa fotografia.</p><dl><div><dt>Somma delle 51 componenti</dt><dd>'+signed(sum,4)+'</dd></div><div><dt>Intercetta del modello</dt><dd>'+signed(ctx.hmeta.intercetta,4)+'</dd></div><div><dt>Totale sulla scala interna</dt><dd>'+signed(logit,4)+'</dd></div></dl><p>Da questo totale il modello ricava il valore con cui ordina i comuni. L’indice in alto è la posizione nella graduatoria: la somma dei contributi non dà l’indice su 100.</p><p>Ogni contributo è coefficiente × dato standardizzato, limitato a ±5 deviazioni standard. I pesi sono quelli stimati sui dati fino al '+ctx.hmeta.training_fino_a+'. Un valore molto grande oltre quel limite non modifica ulteriormente la componente.</p><p>Le variabili correlate possono ricevere contributi di segno opposto. Un contributo negativo non prova che il dato sia favorevole; la mediana descrittiva non è una soglia di sicurezza. I valori sono arrotondati: piccole differenze fra somme delle voci visualizzate e saldo sono possibili.</p><p>Le date indicate sono gli anni di riferimento dei dati: la disponibilità storica completa non è certificata.</p><p>Versione: '+esc(ctx.schema.versione)+'. Scomposizione verificata contro gli indici e i contributi pubblicati.</p></details></div></details>';
 }
 async function render(card,x,year,hz){
  const token=++generation;current={x,year,hz};
  if(!card.classList.contains('fs-scheda'))return;
  const section=document.createElement('section');section.className='ew-explanation';section.setAttribute('aria-label','Spiegazione del punteggio');section.setAttribute('aria-busy','true');section.dataset.ewContext=x.cn+'|'+year+'|'+hz;
  section.innerHTML='<p class="ew-loading" role="status">Caricamento della spiegazione completa del punteggio…</p>';
  (card.querySelector('.fs-avvisi')||card.querySelector('.fs-introduzione')).after(section);
  // Gli indicatori fissi di bilancio restano disponibili nell’area dei conti.
  const facts=card.querySelector('.fs-inbreve'),accounts=card.querySelector('.fs-conti .fs-corpo');
  if(facts&&accounts){facts.querySelector('h3').textContent='Tre dati di bilancio per orientarsi';facts.querySelector('.fs-distinta').textContent='Una sintesi dei conti, distinta dai contributi al punteggio.';accounts.prepend(facts);}
  const original=card.querySelector('.scheda-calcolo');if(original)original.hidden=true;
  const causes=causeSection(card);if(causes)section.after(causes);
  const jump=()=>{const all=section.querySelector('.ew-all-areas');if(all){all.open=true;all.scrollIntoView({block:'start',behavior:'smooth'});}else if(original){card.querySelector('.fs-approfondimenti').open=true;original.open=true;original.scrollIntoView({block:'start',behavior:'smooth'});}};
  facts?.querySelector('[data-fs-apri="calcolo"]')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();jump();});
  try{
   const [schema,meta,pack]=await Promise.all([json('indice.json'),json(year+'/meta.json'),json(year+'/'+String(bucket(x.cn)).padStart(2,'0')+'.json')]);
   if(token!==generation||!card.contains(section)||current.x.cn!==x.cn)return;
   if(schema.versione!==pack.versione||pack.anno!==year)throw new Error('Versione della spiegazione incoerente');
   const row=pack.comuni[x.cn],model=row?.[hz],hmeta=meta.orizzonti[hz];
   if(!model||!hmeta?.disponibile){
    section.removeAttribute('aria-busy');
    if(hmeta?.motivo==='dettaglio_non_allineato'){
     section.innerHTML='<div class="ew-section-head"><span class="ew-kicker">LA LETTURA DEL MODELLO</span><h3>La spiegazione del 2017</h3></div><p>Il dettaglio storico di questa annata comprende i nove macrofattori e i cinque contributi individuali pubblicati. Per il 2017 non è disponibile la scomposizione completa delle 51 componenti.</p><button type="button" class="ew-retry">Apri la spiegazione disponibile</button>';
     if(original)original.hidden=false;
     section.querySelector('button').addEventListener('click',()=>{card.querySelector('.fs-approfondimenti').open=true;original.open=true;original.scrollIntoView({block:'start',behavior:'smooth'});});
    }else section.innerHTML='<h3>Spiegazione non disponibile per questo orizzonte</h3><p>Il dettaglio viene mostrato soltanto quando il modello di quest’anno e orizzonte è valutabile.</p>';
    return;
   }
   const ctx={schema,meta,row,model,hmeta,x,year,hz};
   section.innerHTML=overview(ctx);section.removeAttribute('aria-busy');
   if(original)original.remove();
   section.addEventListener('click',e=>{const b=e.target.closest('[data-ew-open]');if(!b)return;section.querySelector('.ew-all-areas').open=true;const area=section.querySelector('[data-ew-area="'+b.dataset.ewOpen+'"]');area.open=true;area.scrollIntoView({block:'start',behavior:'smooth'});});
   section.dataset.ewLoaded='true';
  }catch(error){
   if(token!==generation||!card.contains(section))return;
   section.innerHTML='<h3>La spiegazione completa non è stata caricata</h3><p>Il punteggio rimane quello del modello. Puoi usare il dettaglio già presente negli approfondimenti.</p><button type="button" class="ew-retry">Riprova</button>';
   section.removeAttribute('aria-busy');if(original)original.hidden=false;
   section.querySelector('.ew-retry').addEventListener('click',()=>{section.remove();if(causes){const d=causes.querySelector('.ew-doc-full');if(d)card.querySelector('.fs-approfondimenti .fs-corpo')?.append(d);causes.remove();}render(card,x,year,hz);});
   console.error('Spiegazione del comune:',error);
  }
 }
 function install(){
  if(typeof apri!=='function')return;
  const old=apri;
  apri=function(x){const result=old.apply(this,arguments);render(document.getElementById('card'),x,ANNO,HZ);return result;};
  for(const name of ['apriFN','apriPreso'])if(typeof root[name]==='function'){const prior=root[name];root[name]=function(){++generation;current=null;return prior.apply(this,arguments);};}
  const card=document.getElementById('card'),key=card?.dataset.fsKey;
  if(key&&typeof DATA!=='undefined'){const x=DATA.find(r=>r.cn===key);if(x)render(card,x,ANNO,HZ);}
 }
 root.SpiegazioniComuni={format,bucket,versioneUI:'2026-12-01'};
 if(document.readyState==='complete')install();else root.addEventListener('load',install,{once:true});
})(window);
