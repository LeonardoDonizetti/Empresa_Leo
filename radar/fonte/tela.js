// A tela do Radar: busca o lugar, desenha o mapa e manda as escolhidas para o CRM do painel.
import * as L from 'leaflet'
import lcss from 'leaflet/dist/leaflet.css'
import css from './estilo.css'
import { lugares } from './dados.js'
import { RAMOS, arruma, chance, dentro, empresa, indice, limpa, palpites, soN } from './regras.js'

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), R = Object.fromEntries(RAMOS.map(r => [r.id, r.nome]))
const UM = { barbearia: 'Barbearia', padaria: 'Padaria', pizzaria: 'Pizzaria', cafe: 'Cafeteria', tatuagem: 'Estúdio de tatuagem', pet: 'Pet shop', dentista: 'Dentista', hospedagem: 'Hospedagem', bar: 'Bar', restaurante: 'Restaurante', beleza: 'Salão ou estética', academia: 'Academia', carro: 'Oficina ou carros', clinica: 'Clínica', roupa: 'Loja de roupas', mercado: 'Mercado', reforma: 'Serviços da casa', casa: 'Móveis e construção', festa: 'Festas e fotografia', curso: 'Curso ou escola', escritorio: 'Escritório', loja: 'Loja' }
const COR = { sem: '#2350dc', rede: '#d9780f', com: '#8b93a7', crm: '#0a8f6c' }, NOME = { sem: 'Sem site', rede: 'Só rede social', com: 'Com site' }, CURTO = { ...NOME, rede: 'Só rede' }
const ATALHOS = ['Tatuapé, São Paulo', 'Mooca, São Paulo', 'Vila Formosa, São Paulo', 'Penha, São Paulo', 'Paraty, RJ']
const fone = t => soN(t).replace(/^55/, '').replace(/^(\d\d)(\d{4,5})(\d{4})$/, '($1) $2-$3'), num = n => n.toLocaleString('pt-BR')
const guardado = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('radar-' + k)); localStorage.setItem('radar-' + k, JSON.stringify(v)) } catch { return null } }

let raiz, D, mapa, camada, contorno, tudo = [], onde = '', edicao = '', sel = null, quantos = 30, ocupado = false, pedido = 0, acha = '', aba = 'lista', desfaz = null
const ramos = new Set(guardado('ramos') || []), marc = new Set(), sit = new Set(['sem', 'rede']), fora = new Set(guardado('fora') || []), op = { tel: true, certo: true, cel: false, ...guardado('op') }
const pontos = new Map(), dns = new Map()
let crm = () => null
const q = s => raiz.querySelector(s), no = x => crm(x)
const diz = (t, erro, botao) => { const s = q('.rs'); s.textContent = t; s.classList.toggle('erro', !!erro); if (botao) s.insertAdjacentHTML('beforeend', ' ' + botao) }

// ---- filtros
const passa = x => !x.grande && !fora.has(x.id) && (!op.tel || x.tel || x.insta) && (!op.cel || x.cel) && (!op.certo || x.certeza >= .6)
const base = () => tudo.filter(passa), noRamo = x => !ramos.size || ramos.has(x.ramo), achou = x => !acha || limpa(x.nome + ' ' + x.rua).includes(acha), vista = () => base().filter(x => noRamo(x) && sit.has(x.situacao) && achou(x))

// ---- o endereço provável responde? É sinal de que a empresa pode ter site
function confere(x) {
  if (!dns.has(x.id)) dns.set(x.id, { p: (async () => {
    let falhou = false
    for (const d of palpites(x)) try {
      const r = await fetch('https://dns.google/resolve?type=A&name=' + encodeURIComponent(d)); if (!r.ok) throw 0
      const j = await r.json(); if (j.Status === 0 && j.Answer?.some(a => a.type === 1)) { dns.get(x.id).ok = true; return dns.get(x.id).acha = d }
    } catch { falhou = true }
    if (!falhou) dns.get(x.id).ok = true
    return ''
  })() })
  return dns.get(x.id).p
}
let vez = 0
async function confereVisiveis(l) { const eu = ++vez, f = l.filter(x => x.situacao !== 'com' && !dns.has(x.id)); await Promise.all([1, 2, 3, 4].map(async () => { for (let x; eu === vez && (x = f.shift());) if (await confere(x) && eu === vez) lista(true) })) }

// ---- desenho
const etiqueta = x => { const c = no(x), a = dns.get(x.id)?.acha; return (c ? `<span class="et" style="--k:${COR.crm}">No CRM</span>` : `<span class="et" style="--k:${COR[x.situacao]}">${NOME[x.situacao]}</span>`) + (a && !c && x.situacao !== 'com' ? `<span class="et" style="--k:#c4232f">Pode ter site: ${esc(a)}</span>` : '') }
const podeIr = x => x.situacao !== 'com' && (x.tel || x.insta) && !no(x)
function numeros() {
  const l = base().filter(noRamo), n = k => l.filter(x => x.situacao === k).length, c = { sem: n('sem'), rede: n('rede'), com: n('com') }
  q('.res').innerHTML = `<h2>${esc(onde)}: ${num(l.length)} ${l.length === 1 ? 'empresa' : 'empresas'}</h2><div class="ba" aria-hidden="true">${Object.keys(c).map(k => `<span style="--k:${COR[k]};flex:${c[k]} 0 0"></span>`).join('')}</div>
<div class="le" role="group" aria-label="O que mostrar">${Object.keys(c).map(k => `<button type="button" data-sit="${k}" aria-pressed="${sit.has(k)}" style="--k:${COR[k]}"><b>${num(c[k])}</b><span>${CURTO[k]}</span></button>`).join('')}</div>`
}
function ramosH() {
  const b = base().filter(x => x.situacao !== 'com'), n = {}; for (const x of b) n[x.ramo] = (n[x.ramo] || 0) + 1
  const l = RAMOS.map(r => ({ ...r, n: n[r.id] || 0 })).sort((a, b) => ramos.has(b.id) - ramos.has(a.id) || b.n - a.n), m = Math.max(1, ...l.map(r => r.n))
  q('.ro').innerHTML = l.map(r => `<button type="button" data-ramo="${r.id}" aria-pressed="${ramos.has(r.id)}" style="--f:${tudo.length ? r.n / m : 0}"><i aria-hidden="true"></i><span>${r.nome}</span><span>${tudo.length ? num(r.n) : ''}</span></button>`).join('')
  q('.tds').hidden = !ramos.size
}
const linha = x => `<li class="${sel?.id === x.id ? 'on' : ''}"><button type="button" role="checkbox" aria-checked="${marc.has(x.id)}" aria-label="Marcar ${esc(x.nome)}" data-marca="${esc(x.id)}"${podeIr(x) ? '' : ' disabled'}><i aria-hidden="true"></i></button><button type="button" class="ab" data-ver="${esc(x.id)}"><b>${esc(x.nome)}</b><small>${esc([R[x.ramo], x.rua].filter(Boolean).join(', '))}</small><small>${esc([x.tel && fone(x.tel), x.insta && '@' + x.insta].filter(Boolean).join(' · ') || 'Sem contato')}</small>${etiqueta(x)}</button></li>`
function lista(soTexto) {
  const l = vista(), livres = l.filter(podeIr), v = l.slice(0, quantos), F = document.activeElement?.dataset, foco = F && (F.ver ? `[data-ver="${CSS.escape(F.ver)}"]` : F.marca ? `[data-marca="${CSS.escape(F.marca)}"]` : F.melhores ? `[data-melhores="${F.melhores}"]` : '')
  const ids = new Set(livres.map(x => x.id)); for (const id of marc) if (!ids.has(id)) marc.delete(id)
  q('.n-l').textContent = num(l.length)
  q('.ml').innerHTML = livres.length ? `<span>Marcar as melhores</span>${[10, 30, 50].map(n => `<button type="button" data-melhores="${n}"${ocupado ? ' disabled' : ''}>${n}</button>`).join('')}${marc.size ? '<button type="button" class="lk" data-nada>Desmarcar</button>' : ''}` : ''
  q('.lo').innerHTML = `${v.length ? '' : `<p>${acha ? 'Nenhuma empresa com esse nome.' : 'Nenhuma empresa com esses filtros.'} Mude os filtros ou mapeie outra área.</p>`}<ul class="li">${v.map(linha).join('')}</ul><div class="tt">${l.length > quantos ? `<button type="button" class="lk" data-mais>Ver mais ${Math.min(30, l.length - quantos)}</button>` : '<span></span>'}${l.length ? '<button type="button" class="lk" data-csv>Baixar planilha</button>' : ''}</div>`
  q('.mb').hidden = !marc.size; q('.mb').innerHTML = `<button type="button" class="bt ch" data-manda${ocupado ? ' disabled' : ''}>${ocupado ? 'Um momento…' : `Mandar ${marc.size} para o CRM`}</button>`
  if (foco) q(foco)?.focus({ preventScroll: true })
  if (!soTexto) confereVisiveis(v)
}
function pinta() {
  camada.clearLayers(); pontos.clear()
  for (const x of vista().reverse()) { const k = no(x) ? 'crm' : x.situacao; pontos.set(x.id, L.circleMarker([x.lat, x.lng], { radius: k === 'com' ? 4 : 7, weight: 1.5, color: '#fff', fillColor: COR[k], fillOpacity: .95 }).on('click', () => escolhe(x)).addTo(camada)) }
  realca()
}
let anel
function realca() { anel?.remove(); anel = sel && L.circleMarker([sel.lat, sel.lng], { radius: 13, weight: 3, color: '#12151f', fill: false, interactive: false }).addTo(mapa) }
function ficha() {
  const f = q('.rf'), x = sel; f.hidden = !x; if (!x) return
  const c = no(x), busca = encodeURIComponent(`${x.nome} ${x.rua} ${x.cidade}`), a = dns.get(x.id), lk = (u, t) => `<a class="bt" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`
  f.innerHTML = `<button type="button" class="fx" data-fecha>Fechar</button><h3>${esc(x.nome)}</h3><p>${esc([R[x.ramo], x.rua, x.cidade].filter(Boolean).join(', '))}</p><p><b>${esc([x.tel && fone(x.tel), x.insta && '@' + x.insta].filter(Boolean).join(' · ') || 'Sem telefone nem Instagram')}</b></p>${etiqueta(x)}
${x.situacao === 'com' || c ? '' : a?.acha ? `<p>O endereço <a href="http://${esc(a.acha)}" target="_blank" rel="noopener">${esc(a.acha)}</a> existe. Abra para ver se é desta empresa.</p>` : a?.ok ? '<p>Testei os endereços mais prováveis e nenhum existe.</p>' : ''}
<div class="ac lks">${lk('https://www.google.com/search?q=' + busca, 'Conferir no Google')}${x.site ? lk(/^https?:/i.test(x.site) ? x.site : 'http://' + x.site, 'Ver o site') : ''}${x.insta ? lk('https://www.instagram.com/' + encodeURIComponent(x.insta) + '/', 'Instagram') : /^https?:/i.test(x.face) ? lk(x.face, 'Facebook') : ''}</div>
<div class="ac dec">${c ? `<button type="button" class="bt ch" data-crm="${esc(c.id)}">Abrir no CRM</button>` : `<button type="button" class="bt" data-esconde${ocupado ? ' disabled' : ''}>Não serve</button>`}<button type="button" class="bt" data-pula>Pular</button>${c || x.situacao === 'com' ? '' : `<button type="button" class="bt" data-um${podeIr(x) && !ocupado ? '' : ' disabled'}>${ocupado ? 'Mandando…' : podeIr(x) ? 'Pôr na fila' : 'Sem contato'}</button>${podeIr(x) ? `<button type="button" class="bt ch" data-ja${ocupado ? ' disabled' : ''}>Chamar agora</button>` : ''}`}</div>`
}
// próxima da lista que ainda pode ir para o CRM, a partir da posição `i`
function avanca(i) { const l = vista(), x = l.slice(i).find(podeIr); if (x) escolhe(x, true, true); else { sel = null; tela(); diz(q('.rs').textContent + ' Você chegou ao fim desta lista.') } }
const posicao = () => vista().findIndex(x => x.id === sel?.id)
function escolhe(x, voa, segue) { sel = x; ficha(); realca(); const i = posicao(); if (i >= quantos) quantos = i + 10; lista(true); if (segue) { q(innerWidth < 900 ? '.rf [data-pula]' : '.li .on')?.[innerWidth < 900 ? 'focus' : 'scrollIntoView']({ block: 'nearest', preventScroll: true }); const p = vista()[i + 1]; if (p && podeIr(p)) confere(p) } if (voa) { if (innerWidth < 900 && !segue) q('.rm').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); mapa.setView([x.lat, x.lng], Math.max(16, mapa.getZoom())) } if (x && x.situacao !== 'com') confere(x).then(() => sel === x && ficha()) }
function filtrosH() { const n = ramos.size + ['cel'].filter(k => op[k]).length; q('.n-f').textContent = n || ''; q('.ativos').innerHTML = [...ramos].map(k => `<button type="button" data-ramo="${k}" aria-label="Tirar o filtro ${R[k]}">${R[k]} ×</button>`).join('') + (op.cel ? '<button type="button" data-tira="cel" aria-label="Tirar o filtro Só com celular">Só com celular ×</button>' : '') }
function tela() { numeros(); ramosH(); filtrosH(); lista(); pinta(); ficha() }
function mostraAba() { raiz.querySelectorAll('[data-aba]').forEach(b => b.setAttribute('aria-selected', b.dataset.aba === aba)); q('.pa-l').hidden = aba !== 'lista'; q('.pa-f').hidden = aba !== 'filtros' }
// lugares já mapeados neste aparelho, com quantas ainda dá para chamar
let texto = ''
function lembra() { if (!texto) return; const n = base().filter(podeIr).length, l = (guardado('recentes') || []).filter(x => x.t !== texto); guardado('recentes', [{ t: texto, n }, ...l].slice(0, 5)); atalhos() }
function atalhos() { const rec = guardado('recentes') || []; q('.rl').innerHTML = '<button type="button" data-perto>Perto de mim</button>' + rec.map(x => `<button type="button" data-lugar="${esc(x.t)}"${x.t === texto ? ' aria-current="true"' : ''}>${esc(x.t.split(',')[0])} <small>${num(x.n)}</small></button>`).join('') + ATALHOS.filter(a => !rec.some(x => x.t === a)).map(a => `<button type="button" data-lugar="${a}">${a.split(',')[0]}</button>`).join('') }

// ---- mapear
let refaz = null
async function mapeia(caixa, nome, forma, inteiro, grande) {
  const eu = ++pedido, p = q('.rp'), barra = (f, t) => { if (eu === pedido) { p.style.setProperty('--f', f); p.querySelector('span').textContent = t } }
  p.hidden = false; refaz = () => mapeia(caixa, nome, forma, inteiro, true); barra(.05, 'Abrindo o mapa de empresas…'); q('.ra').hidden = true; diz('')
  try {
    const r = await lugares(caixa, (a, b) => barra(.1 + .85 * a / b, `Lendo as empresas: ${a} de ${b} partes`), (l, x, y) => { const e = empresa(l, x, y); return e && (!forma || dentro(forma, x, y)) ? e : null }, grande, () => eu === pedido); if (eu !== pedido) return
    tudo = arruma(r.lista); edicao = r.edicao; onde = nome; sel = null; quantos = 30; marc.clear(); acha = ''; q('.pa-l input').value = ''
    raiz.classList.add('cheio'); q('.rs').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); aba = 'lista'; mostraAba(); tela(); lembra(); const n = base().filter(x => noRamo(x) && x.situacao !== 'com').length
    diz(tudo.length ? `Achei ${num(n)} ${n === 1 ? 'empresa' : 'empresas'} sem site próprio${inteiro ? ' em ' + inteiro : ''}. Dados de ${edicao.split('-').reverse().join('/')}.` : 'Não achei empresas nesta área. Afaste um pouco o mapa e tente de novo.')
  } catch (e) { if (eu === pedido) e.message === 'confirma' ? diz(`Área grande: vai baixar uns ${e.mb} MB. No celular, prefira o Wi-Fi.`, false, '<button type="button" data-grande>Mapear mesmo assim</button>') : diz(e.message === 'grande' ? 'Essa área é grande demais para uma vez só. Escolha um bairro ou aproxime o mapa.' : 'A lista de empresas não respondeu. Confira a internet e tente de novo.', true) }
  if (eu === pedido) p.hidden = true
}
function limites(c) { contorno?.remove(); mapa.fitBounds([[c[1], c[0]], [c[3], c[2]]], { animate: false }); q('.ra').hidden = true }
async function busca(t) {
  t = t.trim(); if (!t) return diz('Escreva uma cidade ou um bairro.', true)
  q('.rb input').value = t; diz('Procurando o lugar…'); const eu = ++pedido; q('.rp').hidden = true; let l
  try {
    const u = new URLSearchParams({ q: t, format: 'jsonv2', countrycodes: 'br', limit: 5, polygon_geojson: 1, polygon_threshold: .0005, 'accept-language': 'pt-BR' }), pega = async () => { const r = await fetch('https://nominatim.openstreetmap.org/search?' + u, { referrerPolicy: 'origin' }); if (!r.ok) throw 0; return r.json() }
    l = await pega().catch(() => new Promise(k => setTimeout(k, 2000)).then(pega)) // o serviço às vezes recusa o primeiro pedido
  } catch { return eu === pedido && diz('A busca de lugares não respondeu. Arraste o mapa até o lugar e toque em Mapear esta área.', true) }
  if (eu !== pedido) return
  const a = l.find(x => x.category === 'boundary' && /Polygon/.test(x.geojson?.type) && Math.hypot(x.lat - l[0].lat, x.lon - l[0].lon) < .2) || l[0]; if (!a) return diz('Não achei esse lugar. Escreva também a cidade, como "Centro, Paraty".', true)
  const forma = /Polygon/.test(a.geojson?.type) ? a.geojson : null, [s, n, o, e] = a.boundingbox.map(Number), la = +a.lat, lo = +a.lon
  const c = forma ? [o, s, e, n] : [lo - .013, la - .012, lo + .013, la + .012] // bairro sem contorno: uns 1,3 km para cada lado
  guardado('lugar', t); texto = t; limites(c); if (forma) contorno = L.geoJSON(forma, { style: { color: '#12151f', weight: 2, dashArray: '5 5', fill: false }, interactive: false }).addTo(mapa)
  await mapeia(c, a.name || t, forma, (a.display_name || t).split(', ').filter(p => !/^Região/.test(p)).slice(0, 2).join(', ')) // com a cidade, para ele ver se é o lugar certo
}
const daTela = () => { texto = ''; const b = mapa.getBounds(); contorno?.remove(); return mapeia([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], 'Área do mapa') }
function perto() {
  if (!navigator.geolocation) return diz('Este aparelho não informa a localização.', true); diz('Pegando sua localização…')
  navigator.geolocation.getCurrentPosition(p => { const { latitude: a, longitude: o } = p.coords, c = [o - .013, a - .012, o + .013, a + .012]; texto = ''; limites(c); mapeia(c, 'Perto de você') }, () => diz('Sem permissão para usar sua localização. Escreva o bairro na busca.', true), { timeout: 12000 })
}

// ---- mandar para o CRM
const TARDE = new Set(['padaria', 'pizzaria', 'cafe', 'bar', 'restaurante']), POR_DIA = 5
function prontos(l) {
  const cheio = {}, cs = D.contatos(); for (const c of cs) if (c.quando && c.passo !== 'encerrado') { const d = c.quando.slice(0, 10); cheio[d] = (cheio[d] || 0) + 1 }
  let ordem = Math.max(0, ...cs.map(c => c.ordem || 0)); const evita = [0, 1, 6]
  return l.map(x => {
    let d = D.bom({ evita }, D.soma(D.hoje(), 1)); while ((cheio[d] || 0) >= POR_DIA) d = D.bom({ evita }, D.soma(d, 1)); cheio[d] = (cheio[d] || 0) + 1
    const hora = TARDE.has(x.ramo) ? '14:30' : '10:00', id = (x.id.split('@')[0].replace(/^-|-$/g, '').slice(0, 40) || 'empresa') + '-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36).slice(-5)
    return [id, { nome: x.nome.slice(0, 80), telefone: x.tel, whatsapp: '', instagram: x.insta, ramo: UM[x.ramo], bairro: (onde === 'Área do mapa' || onde === 'Perto de você' ? x.cidade : onde).slice(0, 50), acao: x.tel ? 'ligar' : 'direct', projeto: cs[0]?.projeto || 'sites', status: 'novo', passo: 'primeira', quando: d + 'T' + hora, hora, evita, ordem: ++ordem,
      fato: `${x.situacao === 'rede' ? 'Usa rede social no lugar de site próprio.' : 'Não achei site nos dados abertos.'}${x.rua ? ' Endereço: ' + x.rua + '.' : ''} Confira no Google antes de ligar.`, mapa: x.id, origem: 'radar', situacao: x.situacao, celular: x.cel, chance: +chance(x).toFixed(2), cidade: x.cidade, lat: x.lat, lng: x.lng, historico: [{ em: D.agora(), o: 'Entrou no CRM pelo Radar' }] }]
  })
}
const atualiza = () => { crm = indice(D.contatos()) }
// marca as melhores que passam no teste de endereço; quem parece ter site dá lugar à próxima
async function melhores(n) {
  if (ocupado) return; ocupado = true; marc.clear(); diz(`Testando as melhores, para deixar de fora quem parece ter site…`); lista(true)
  const f = vista().filter(podeIr), bons = []; let pulou = 0
  while (bons.length < n && f.length) { const g = f.splice(0, Math.min(10, n - bons.length)), r = await Promise.all(g.map(confere)); g.forEach((x, i) => r[i] ? pulou++ : bons.push(x)) }
  ocupado = false; bons.forEach(x => marc.add(x.id)); lista(true); diz(`Marquei ${bons.length}${pulou ? ` e pulei ${pulou} que ${pulou === 1 ? 'parece' : 'parecem'} ter site` : ''}. Confira e toque em Mandar.`)
}
// `ja`: abre o cartão com a mensagem pronta assim que salva
async function manda(l, avisa, ja) {
  if (ocupado) return; ocupado = true; lista(true); ficha(); let duvida = [], foi = false, id; const onde = posicao()
  try {
    if (avisa) { const r = await Promise.all(l.map(confere)); duvida = l.filter((x, i) => r[i]); l = l.filter((x, i) => !r[i]) }
    l = l.filter(podeIr); const p = prontos(l), dias = [...new Set(p.map(x => x[1].quando.slice(0, 10)))], frase = p.length ? await D.cria(p) : ''; atualiza(); id = p[0]?.[0]; l.forEach(x => marc.delete(x.id)); duvida.forEach(x => marc.delete(x.id)); foi = p.length > 0
    const dt = d => d.slice(5).split('-').reverse().join('/')
    diz((typeof frase === 'string' && frase ? frase : p.length ? `${p.length === 1 ? p[0][1].nome + ' entrou' : p.length + ' empresas entraram'} no CRM. ${p[0][1].acao === 'ligar' || p.length > 1 ? 'Primeiro contato' : 'Direct'} ${dias.length > 1 ? `de ${dt(dias[0])} a ${dt(dias.at(-1))}` : 'em ' + dt(dias[0])}.` : '') + (duvida.length ? ` ${duvida.length === 1 ? duvida[0].nome + ' ficou de fora porque pode ter site.' : duvida.length + ' ficaram de fora porque podem ter site.'}` : ''), false, p.length === 1 ? `<button type="button" data-crm="${esc(p[0][0])}">Abrir no CRM</button>` : '')
  } catch { diz('Não salvou no CRM. Confira a internet e tente de novo.', true) }
  ocupado = false; lembra(); numeros(); lista(true); pinta(); if (!avisa && foi) avanca(onde + 1); else ficha()
  if (ja && foi) D.chama(id)
}
function planilha() {
  const c = v => { v = String(v ?? ''); return '"' + (/^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""') + '"' }, l = [['Nome', 'Ramo', 'Telefone', 'Instagram', 'Endereço', 'Cidade', 'Situação', 'Pode ter site'], ...vista().map(x => [x.nome, R[x.ramo], fone(x.tel), x.insta, x.rua, x.cidade, NOME[x.situacao], x.site || dns.get(x.id)?.acha || ''])]
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + l.map(r => r.map(c).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = `empresas-${onde.toLowerCase().replace(/[^a-z0-9à-ú]+/g, '-')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

// ---- começo
function monta() {
  const st = document.createElement('style'); st.textContent = lcss.replace(/url\([^)]*\)/g, 'none') + css; document.head.append(st)
  raiz.innerHTML = `<form class="rb" role="search"><input type="search" name="q" autocomplete="off" placeholder="Cidade ou bairro" aria-label="Cidade ou bairro" value="${esc(guardado('lugar') || '')}"><button class="bt ch">Mapear</button></form>
<div class="rl" role="group" aria-label="Lugares rápidos"></div><p class="rs" role="status"></p>
<div class="rt"><div class="rc papel"><div class="res"></div>
<div class="ab2" role="tablist" aria-label="Lista ou filtros"><button type="button" role="tab" data-aba="lista">Lista <span class="n-l"></span></button><button type="button" role="tab" data-aba="filtros">Filtros <span class="n-f"></span></button></div>
<div class="ativos"></div>
<div class="pa-l" role="tabpanel"><input type="search" class="ac-n" placeholder="Procurar pelo nome ou rua" aria-label="Procurar na lista pelo nome ou rua" autocomplete="off"><div class="ml" role="group" aria-label="Marcar as melhores"></div><div class="lo"></div></div>
<div class="pa-f" role="tabpanel"><label class="op"><input type="checkbox" data-op="cel"${op.cel ? ' checked' : ''}>Só com celular</label><label class="op"><input type="checkbox" data-op="tel"${op.tel ? ' checked' : ''}>Só com telefone ou Instagram</label><label class="op"><input type="checkbox" data-op="certo"${op.certo ? ' checked' : ''}>Só as que devem estar abertas</label><div class="tt"><h2>Ramos</h2><button type="button" class="lk tds" data-todos>Mostrar todos</button></div><div class="ro"></div></div>
<div class="mb" hidden></div></div>
<div class="rm"><div class="mp"></div><button type="button" class="bt ch ra" data-area hidden>Mapear esta área</button><div class="rp" hidden><span role="status"></span><i></i><button type="button" class="bt" data-cancela>Cancelar</button></div><div class="rf" role="region" aria-label="Empresa escolhida" hidden></div></div></div>`
  mapa = L.map(q('.mp'), { preferCanvas: true, zoomControl: false }).setView([-23.55, -46.575], 13); L.control.zoom({ position: 'topright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa); mapa.attributionControl.setPrefix(false)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, referrerPolicy: 'origin', attribution: 'Mapa © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, empresas <a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noopener">Overture Maps</a>' }).addTo(mapa)
  camada = L.layerGroup().addTo(mapa); mapa.on('dragend zoomend', () => { if (q('.rp').hidden) q('.ra').hidden = mapa.getZoom() < 12 }); q('.ra').hidden = false
  new ResizeObserver(() => mapa.invalidateSize()).observe(q('.rm'))
  q('form').addEventListener('submit', e => { e.preventDefault(); q('.rb input').blur(); busca(e.target.q.value) })
  raiz.addEventListener('change', e => { const o = e.target.dataset.op; if (o) { op[o] = e.target.checked; guardado('op', op); quantos = 30; tela() } })
  let t; q('.ac-n').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { acha = limpa(e.target.value).trim(); quantos = 30; lista(); pinta() }, 180) })
  document.addEventListener('keydown', e => { if (!sel || !raiz.offsetParent || e.target.closest?.('input,dialog,select,textarea') || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { sel = null; ficha(); realca(); lista(true) } else if (e.key === 'ArrowRight' && !e.target.closest?.('.leaflet-container')) { e.preventDefault(); avanca(posicao() + 1) } })
  raiz.addEventListener('click', e => {
    const b = e.target.closest('button'), d = b?.dataset; if (!d) return
    if (d.lugar) busca(d.lugar); else if ('perto' in d) perto(); else if ('area' in d) daTela()
    else if (d.ramo) { ramos.has(d.ramo) ? ramos.delete(d.ramo) : ramos.add(d.ramo); guardado('ramos', [...ramos]); quantos = 30; tela(); q(`.ro [data-ramo="${d.ramo}"]`).focus({ preventScroll: true }) }
    else if ('todos' in d) { ramos.clear(); guardado('ramos', []); tela() } else if (d.aba) { aba = d.aba; mostraAba() } else if (d.tira) { op[d.tira] = false; guardado('op', op); q(`[data-op=${d.tira}]`).checked = false; tela() }
    else if ('grande' in d) refaz?.(); else if ('cancela' in d) { pedido++; q('.rp').hidden = true; q('.ra').hidden = false; diz('Busca cancelada.') }
    else if (d.sit) { sit.has(d.sit) ? sit.delete(d.sit) : sit.add(d.sit); quantos = 30; tela(); q(`[data-sit="${d.sit}"]`).focus({ preventScroll: true }) }
    else if (d.marca) { marc.has(d.marca) ? marc.delete(d.marca) : marc.add(d.marca); lista(true) }
    else if (d.melhores) melhores(+d.melhores); else if ('nada' in d) { marc.clear(); lista(true) }
    else if ('pula' in d) avanca(posicao() + 1)
    else if (d.ver) escolhe(tudo.find(x => x.id === d.ver), true); else if ('fecha' in d) { sel = null; ficha(); realca(); lista(true) }
    else if ('mais' in d) { quantos += 30; lista() } else if ('csv' in d) planilha()
    else if ('manda' in d) manda(tudo.filter(x => marc.has(x.id)), true); else if ('um' in d) manda([sel]); else if ('ja' in d) manda([sel], false, true); else if (d.crm) D.abre(d.crm)
    else if ('esconde' in d) { const i = posicao(); desfaz = sel; fora.add(sel.id); guardado('fora', [...fora].slice(-2000)); marc.delete(sel.id); diz(sel.nome + ' saiu da lista neste aparelho.', false, '<button type="button" data-rvolta>Desfazer</button>'); sel = null; tela(); lembra(); avanca(i) }
    else if ('rvolta' in d && desfaz) { fora.delete(desfaz.id); guardado('fora', [...fora]); const x = desfaz; desfaz = null; diz(x.nome + ' voltou para a lista.'); tela(); lembra(); escolhe(x, true, true) }
  })
  atalhos(); ramosH(); filtrosH(); aba = 'filtros'; mostraAba()
}
let antes = ''
export function mostra(el, deps) {
  D = deps; if (!raiz) { raiz = el; monta() }
  const k = D.contatos().map(c => c.id + c.telefone).join(); if (k !== antes) { antes = k; atualiza(); if (tudo.length) { lista(true); pinta(); ficha() } }
  requestAnimationFrame(() => mapa.invalidateSize())
}
