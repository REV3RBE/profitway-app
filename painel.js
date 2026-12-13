// Painel do Termômetro Global: o MESMO arquivo no app do Windows (app/ui) e no do iPhone (iphone).
// Só mostra; o cálculo vem pronto do termometro_core.py.
const $=id=>document.getElementById(id);
const SINAIS=[['S&P futuro (ES)','fechamento de ontem'],['S&P 500','fechamento de ontem'],['VIX','cair conta como alta'],['EWZ','Brasil em Nova York'],['VALE ADR','Vale em Nova York'],['Minério Dalian','fechamento de hoje'],['Hang Seng','fechamento de hoje']];
const SUB={'fech. ontem':'fechamento de ontem','fech. hoje':'fechamento de hoje','cair = +1':'cair conta como alta','Brasil em NY':'Brasil em Nova York','Vale em NY':'Vale em Nova York'};
const ROTEIRO=[['08h50','termômetro',530],['09h00','entrada A',540],['09h15','entrada B',555],['09h45','gap',585],['11h00','direção',660],['17h45','zera tudo',1065]];
const SEM=['dom','seg','ter','qua','qui','sex','sáb'];
const dia=iso=>new Date(iso+'T12:00:00'), dm=d=>d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
const num=v=>(v>0?'+':v<0?'−':'')+Math.abs(v);
const pct=x=>(x<0?'−':'+')+Math.abs(x*100).toFixed(2).replace('.',',')+'%';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function agoraBR(){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
 const g=t=>p.find(x=>x.type===t).value,iso=`${g('year')}-${g('month')}-${g('day')}`;
 return {iso,min:+g('hour')*60+ +g('minute'),fds:[0,6].includes(dia(iso).getDay())}}
function proximo(a){const d=dia(a.iso);if(a.fds||a.min>=530)do d.setDate(d.getDate()+1);while([0,6].includes(d.getDay()));return d}

// regras das entradas das 9h (iguais às do indicador): A = ±5 contra o gap; B = ±3 a favor do movimento, só se não houve A
function entradas(T){const a=Math.abs(T),up=T>0,lado=up?'Compra':'Venda',g=up?'baixa':'alta',ac=up?'acima':'abaixo',s=up?'+':'−';
 if(a>=5)return [{on:1,t:lado,d:`se abrir em <b>gap de ${g}</b>. Stop = alvo = 0,4 ADR. Zera 10h30.`},{t:'Reserva',d:`se não houver A: ${lado.toLowerCase()} com preço ${ac} da abertura. Stop = alvo = 0,3 ADR.`}];
 if(a>=3)return [{t:'Sem entrada',d:`só com ${s}5 ou mais forte. Hoje vale a entrada B.`},{on:1,t:lado,d:`se o preço estiver <b>${ac} da abertura</b>. Stop = alvo = 0,3 ADR. Zera 10h30.`}];
 return [{t:'Sem entrada',d:'precisa de ±5 ou mais forte no termômetro.'},{t:'Sem entrada',d:'precisa de ±3 ou mais forte. O gap das 9h45 e as 11h seguem valendo.'}]}

const CARTOES={
hero:`<div class="spot"></div><div class="eb" id="eb">Termômetro de hoje</div><div class="dt" id="dt">—</div><div class="big" id="num">0</div><div class="lbl"><span id="vies">—</span><small id="cont">&nbsp;</small></div>
 <div class="esc"><div class="tr" id="tr"></div><div class="nums" id="nums"></div><div class="zn"><span>9h00 venda ≤ −5</span><span>neutro</span><span>9h00 compra ≥ +5</span></div></div>
 <div class="dia"><div class="eb">Roteiro do dia</div><div class="tl" id="tl"></div></div>`,
sinais:`<div class="eb" style="margin-bottom:6px">7 sinais externos</div><div id="linhas"></div>`,
ents:`<div class="ent" id="eA"><div class="h">09H00 · ENTRADA A</div><div class="a"></div><div class="d"></div></div><div class="ent" id="eB"><div class="h">09H15 · ENTRADA B</div><div class="a"></div><div class="d"></div></div>`,
cta:`<div class="tx" id="ctx"></div><button class="btn" id="copiar" hidden></button>`,
st:`<div class="dot"></div><span class="tt" id="stt">—</span><div class="sep"></div><span class="hr" id="hora"></span><div class="sep s2"></div><span class="px" id="prox"></span><button class="rf" id="rf">↻ Atualizar</button>`};
function montar(){for(const k in CARTOES)$(k).innerHTML=CARTOES[k];
 for(let v=-7;v<=7;v++){$('tr').insertAdjacentHTML('beforeend',`<i data-v="${v}" class="${v<=-3?'r':v>=3?'g':''}"></i>`);$('nums').insertAdjacentHTML('beforeend',`<span data-v="${v}">${num(v)}</span>`)}
 $('tl').innerHTML=ROTEIRO.map(r=>`<div><i></i><b>${r[0]}</b><span>${r[1]}</span></div>`).join('');
 $('copiar').addEventListener('click',copiar)}

let TOTAL=null;
async function copiar(){const t=String(TOTAL),b=$('copiar'),antes='Copiar '+num(TOTAL);let ok=true;
 try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();ok=document.execCommand('copy');a.remove()}
 b.textContent=ok?'Copiado ✓':'Não copiou';setTimeout(()=>{if(TOTAL!==null)b.textContent=antes},1600)}

function roteiro(vale){const a=agoraBR();let prox=-1;[...$('tl').children].forEach((el,k)=>{const feito=vale&&a.min>=ROTEIRO[k][2];if(vale&&!feito&&prox<0)prox=k;el.className=feito?'ok':prox===k?'nx':''})}
function estado(cls,txt,hora,prox,dica){$('st').className=$('st').className.replace(/ ?(aviso|carregando|parado)/g,'')+(cls?' '+cls:'');$('stt').textContent=txt;$('stt').title=dica||'';
 const h=$('hora'),p=$('prox');h.textContent=hora||'';p.textContent=prox||'';h.hidden=h.previousElementSibling.hidden=!hora;p.hidden=p.previousElementSibling.hidden=!prox}

let ANIM=0,VALE=false,DIA='';
function contar(T){const id=++ANIM,t0=performance.now(),n=$('num');(function f(t){if(id!==ANIM)return;let q=Math.min(1,Math.max(0,(t-t0)/900));q=1-Math.pow(1-q,3);n.textContent=num(Math.round(T*q));if(q<1)requestAnimationFrame(f)})(t0)}

// d: {data,total,sinais,avisos,calculado}; no fim de semana mostra o último pregão
function mostrar(d,animar){const a=agoraBR(),tem=!!(d&&d.sinais&&d.sinais.length),avisos=(d&&d.avisos)||[];
 const modo=!tem?(a.fds?'fds':avisos.length?'erro':'espera'):a.fds?'fds':d.data===a.iso?'ok':'espera';
 const vale=tem&&(modo==='ok'||modo==='fds'),T=vale?d.total:null,f=vale?Math.abs(T):0,R=document.documentElement.style;
 TOTAL=modo==='ok'?T:null;VALE=modo==='ok';DIA=a.iso;
 const [c,rgb]=f>=3?(T>0?['#4ade80','74,222,128']:['#ff6b6b','255,107,107']):['#cfcfd1','170,170,174'];R.setProperty('--c',c);R.setProperty('--crgb',rgb);
 const D=dia(vale?d.data:a.iso),txt=D.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'});
 $('eb').textContent=modo==='fds'&&vale?'Termômetro do último pregão':'Termômetro de hoje';$('dt').textContent=txt[0].toUpperCase()+txt.slice(1);
 const S=vale?d.sinais:SINAIS.map(([nome,sub])=>({nome,sub,ref:'—',var:null,voto:0,vazio:1}));
 const up=S.filter(s=>s.voto>0).length,dn=S.filter(s=>s.voto<0).length,falta=vale?S.filter(s=>!s.ok).length:0;
 $('vies').textContent=vale?(f>=3?`Viés ${T>0?'comprador':'vendedor'} ${f>=5?'forte':'moderado'}`:'Neutro'):modo==='fds'?'Sem pregão hoje':modo==='erro'?'Sem dados':'Aguardando o cálculo';
 $('cont').textContent=vale?`${up} ${up===1?'sinal':'sinais'} de alta · ${dn} de baixa${falta?` · ${falta} sem dado`:''}`:modo==='espera'?'sai até 08h50':'\u00a0';
 document.querySelectorAll('#tr [data-v],#nums [data-v]').forEach(e=>e.classList.toggle('on',vale&&+e.dataset.v===T));
 $('linhas').innerHTML=S.map((s,k)=>`<div class="row${animar?' e':''}" style="--d:${500+k*70}ms"><div class="nm"><b>${esc(s.nome)}</b><span>${esc(SUB[s.sub]||s.sub)}</span></div><div class="q">${esc(s.ref)}</div><div class="v">${s.var==null?'—':pct(s.var)}</div><div class="pill ${s.vazio?'':!s.ok?'f':s.voto>0?'p':s.voto<0?'m':''}">${s.vazio?'·':!s.ok?'?':num(s.voto)}</div></div>`).join('');
 const E=vale?entradas(T):[0,1].map(()=>({t:'—',d:modo==='fds'?'Sem pregão hoje.':'Depende do termômetro do dia.'}));
 ['eA','eB'].forEach((id,k)=>{const el=$(id);el.className='ent '+(E[k].on?'on':'off');el.querySelector('.a').textContent=E[k].t;el.querySelector('.d').innerHTML=E[k].d});
 const b=$('copiar');b.hidden=TOTAL===null;if(TOTAL!==null)b.textContent='Copiar '+num(T);
 $('ctx').innerHTML=modo==='ok'?(avisos.length?`<b>Número incompleto:</b> falta dado. Toque em Atualizar e confira antes de digitar <code>${num(T)}</code> no Profit.`:`<b>No Profit:</b> digite <code>${num(T)}</code> no parâmetro <code>Termometro</code> do OPERACIONAL GAMA e clique em OK.`)
  :modo==='fds'?(vale?`<b>Hoje não tem pregão.</b> O número acima é de ${SEM[D.getDay()]} ${dm(D)}; não use na segunda.`:'<b>Hoje não tem pregão.</b>'):`<b>No Profit:</b> espere o número de hoje sair para digitar no parâmetro <code>Termometro</code>.`;
 const p=proximo(a),px=`próximo: ${SEM[p.getDay()]} ${dm(p)} · 08h50`;
 if(modo==='fds')estado('parado','Sem pregão hoje','',px);
 else if(modo==='espera')estado('aviso','Aguardando o cálculo de hoje (sai até 08h50)');
 else if(avisos.length)estado('aviso',avisos[0]+(avisos.length>1?` (+${avisos.length-1})`:''),'','',avisos.join('\n'));
 else estado('','Dados de hoje OK',d.calculado||'',px);
 roteiro(VALE);++ANIM;
 if(T===null)$('num').textContent='—';else if(animar){$('num').textContent='0';setTimeout(()=>contar(T),350)}else $('num').textContent=num(T);
 requestAnimationFrame(()=>document.body.classList.add('go'))}
setInterval(()=>{if($('tl')&&$('tl').children.length)roteiro(VALE&&agoraBR().iso===DIA)},20000);
