// Regras que decidem o que é empresa boa para o Leo. Sem tela e sem rede, para dar para testar.
export const limpa = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export const soN = s => String(s || '').replace(/\D/g, '')

// [id, nome, palavras no nome (sem acento), tipos da Overture]. Vale o primeiro que bater.
const t = s => new Set(s.split(' '))
export const RAMOS = [
  ['barbearia', 'Barbearias', /\bbarbe(ar|r|aria)/, t('barber')],
  ['padaria', 'Padarias e doces', /\b(padaria|panific|confeitaria|doceria|docinhos)|\bpaes\b|\bbolos\b/, t('bakery dessert_shop donut_shop candy_store chocolatier cupcake_shop patisserie_cake_shop')],
  ['pizzaria', 'Pizzarias', /\b(pizzaria|esfiharia)/, t('pizza_restaurant')],
  ['cafe', 'Cafés e sorvetes', /\b(cafeteria|sorveteria|acaiteria)/, t('coffee_shop cafe smoothie_juice_bar ice_cream_shop')],
  ['tatuagem', 'Tatuagem', /\b(tattoo|tatuag)/, t('tattoo_and_piercing tattoo')],
  ['pet', 'Pet shops e veterinários', /\bpet ?shop|\bveterinari/, t('animal_or_pet_service animal_and_pet_store')],
  ['dentista', 'Dentistas', /\bodonto/, t('dental_clinic')],
  ['hospedagem', 'Pousadas e hotéis', /\b(pousada|hostel)\b/, t('hotel lodging inn bed_and_breakfast private_lodging resort')],
  ['bar', 'Bares', null, t('bar lounge brewery non_alcoholic_beverage_venue alcoholic_beverage_venue')],
  ['restaurante', 'Restaurantes e lanches', null, t('restaurant fast_food_restaurant casual_eatery food_truck_stand food_service food_and_drink')],
  ['beleza', 'Salões e estética', null, t('personal_or_beauty_service wellness_service')],
  ['academia', 'Academias e estúdios', null, t('gym fitness_studio sport_or_fitness_facility martial_arts_club')],
  ['carro', 'Oficinas e carros', null, t('automotive_service vehicle_service vehicle_parts_store auto_dealer vehicle_dealer')],
  ['clinica', 'Clínicas e terapias', null, t('physical_medicine_and_rehabilitation behavioral_or_mental_health_clinic complementary_and_alternative_medicine specialized_health_care vision_or_eye_care_clinic')],
  ['roupa', 'Roupas, calçados e óticas', null, t('fashion_and_apparel_store')],
  ['mercado', 'Mercados e empórios', null, t('food_and_beverage_store convenience_store')],
  ['reforma', 'Reformas e serviços da casa', null, t('home_service building_or_construction_service laundry_service architectural_designer')],
  ['casa', 'Móveis e construção', null, t('hardware_home_and_garden_store')],
  ['festa', 'Festas e fotografia', null, t('event_or_party_service event_photography_service event_venue')],
  ['curso', 'Cursos e escolinhas', null, t('specialty_school tutoring_service preschool')],
  ['escritorio', 'Advogados e contadores', null, t('attorney_or_law_firm legal_service accountant')],
  ['loja', 'Outras lojas', null, t('flowers_and_gifts_store personal_care_and_beauty_store electronics_store sporting_goods_store arts_crafts_and_hobby_store books_music_and_video_store toys_and_games_store specialty_store second_hand_store office_supply_store musical_instrument_and_pro_audio_store printing_service')]
].map(([id, nome, re, tipos]) => ({ id, nome, re, tipos }))

export function ramoDe(l) {
  const n = limpa(l.names?.primary), tipos = [l.taxonomy?.primary, l.basic_category]
  const serve = r => tipos.some(x => r.tipos.has(x))
  if (!RAMOS.some(serve)) return '' // condomínio, igreja, órgão público: fora, mesmo com nome parecido
  return (RAMOS.find(r => r.re?.test(n)) || RAMOS.find(r => r.tipos.has(tipos[0])) || RAMOS.find(serve)).id
}

// endereço de rede social, WhatsApp, lista de links ou app de entrega não é site próprio
const REDE = /(^|\.)(instagram\.com(\.br)?|facebook\.com|fb\.com|fb\.me|m\.me|tiktok\.com|youtube\.com|youtu\.be|twitter\.com|x\.com|linkedin\.com|linktr\.ee|linktree\.com|beacons\.ai|bio\.site|bio\.link|linkme\.bio|linkbio\.co|lnk\.bio|msha\.ke|instabio\.cc|campsite\.bio|wa\.me|wa\.link|whatsapp\.com|whats\.link|contate\.me|bit\.ly|tinyurl\.com|goo\.gl|google\.com(\.br)?|ifood\.com\.br|rappi\.com\.br|anota\.ai|cardapioweb\.com|goomer\.app|trinks\.com|booksy\.com|doctoralia\.com\.br|airbnb\.com(\.br)?|booking\.com|mercadolivre\.com\.br|shopee\.com\.br|parkopedia\.com\.br)$/
const CORREIO = /^(gmail|hotmail|outlook|yahoo|uol|bol|terra|ig|live|icloud|msn|globo|globomail|me|aol|zipmail|r7|oi|superig|ymail)\./
const casa = u => { try { return new URL(/^https?:/i.test(u) ? u : 'http://' + u).hostname.toLowerCase().replace(/^www\./, '') } catch { return '' } }
const PERFIL = /instagram\.com(?:\.br)?\/(?:_u\/)?([a-z0-9._]{2,30})\/?(?:[?#]|$)/i

export function telefone(l) {
  for (const p of l.phones || []) {
    let n = /^\+55/.test(p) ? soN(p).slice(2) : soN(p).replace(/^55(?=\d{10,11}$)/, '')
    if (/^[1-9]\d[6-9]\d{7}$/.test(n)) n = n.slice(0, 2) + '9' + n.slice(2) // celular anotado antes do nono dígito
    if (/^[1-9][1-9](9\d{8}|[2-5]\d{7})$/.test(n)) return '+55' + n
  }
  return ''
}

const REDES_GRANDES = /\b(mc ?donald|burger king|subway|habib|bob'?s\b|sodie|fabrica de bolo|rei do mate|casa do pao de queijo|china in box|divino fogao|outback|starbucks|cacau show|kopenhagen|brasil cacau|o boticario|natura|smart ?fit|bluefit|drogasil|droga ?raia|drogaria sao paulo|carrefour|pao de acucar|extra hiper|assai|atacadao|dia supermercado|oxxo|petz|cobasi|cvc|localiza|kumon|wizard|ccaa|fisk|5 ?a ?sec|chilli beans|oticas carol|casas bahia|magazine luiza|americanas|renner|riachuelo|hering|pizza hut|domino'?s|spoleto|giraffas|espaco ?laser|odontocompany|sorridents|oral ?sin|ipiranga|petrobras|shell|ibis|accor)\b/

/** Transforma o registro da Overture no que a tela usa, ou null se não serve. */
export function empresa(l, lng = l.lng, lat = l.lat) {
  const nome = (l.names?.primary || '').trim(), ramo = ramoDe(l)
  if (!nome || !ramo || /clos/.test(l.operating_status || '')) return null
  const sites = (l.websites || []).filter(Boolean), links = [...sites, ...(l.socials || [])], tel = telefone(l)
  const proprio = sites.find(u => { const c = casa(u); return c && !REDE.test(c) })
  const e = l.addresses?.[0] || {}, email = (l.emails || []).map(x => String(x).split('@')[1]?.toLowerCase()).find(d => d && !CORREIO.test(d))
  const insta = links.map(u => String(u).match(PERFIL)?.[1]).find(x => x && !/^(p|reel|reels|explore|stories|accounts)$/i.test(x)) || ''
  return {
    id: limpa(nome).replace(/[^a-z0-9]+/g, '-') + '@' + lat.toFixed(4) + ',' + lng.toFixed(4),
    nome, ramo, lat, lng, tel, cel: /^\+55\d\d9/.test(tel), insta,
    face: links.find(u => /facebook\.com\//i.test(u)) || '', site: proprio || '', situacao: proprio ? 'com' : sites.some(u => casa(u)) || insta ? 'rede' : 'sem',
    rua: e.freeform || '', cidade: e.locality || '', dominio: email || '', certeza: l.confidence || 0,
    grande: !!l.brand?.wikidata || REDES_GRANDES.test(limpa(nome))
  }
}

/** Quanto vale a pena chamar: Instagram ativo e celular ajudam mais. */
export const chance = x => (x.insta ? 2 : 0) + (x.cel ? 1.5 : x.tel ? 1 : 0) + x.certeza

/** Tira repetidas (mesmo telefone, ou mesmo nome a menos de 150 m) e ordena pelas melhores de chamar. */
export function arruma(lista) {
  const nota = chance, l = lista.slice().sort((a, b) => (b.site ? 1 : 0) - (a.site ? 1 : 0) || nota(b) - nota(a))
  const tels = new Map(), nomes = new Map(), sai = []
  for (const x of l) { // as com site vêm antes: se a cópia sem site tem o mesmo telefone, ela sai
    const n = limpa(x.nome).replace(/[^a-z0-9]/g, ''), perto = (nomes.get(n) || []).some(y => Math.abs(y.lat - x.lat) < .00135 && Math.abs(y.lng - x.lng) < .00145)
    if (x.tel && tels.has(x.tel) || perto) continue
    if (x.tel) tels.set(x.tel, x); nomes.set(n, [...(nomes.get(n) || []), x]); sai.push(x)
  }
  for (const v of nomes.values()) if (v.length > (l.length > 8000 ? 9 : 3)) for (const x of v) x.grande = true // mesmo nome em muitos pontos: rede. Em cidade grande o nome comum se repete mais
  return sai.sort((a, b) => nota(b) - nota(a))
}

/** Endereços que a empresa usaria se tivesse site. */
export function palpites(x) {
  const fora = /^(de|da|do|das|dos|e|a|o|ltda|me|eireli|&)$/, p = limpa(x.nome).split(/\s[-|–]\s/)[0].replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean)
  const tudo = p.join(''), curto = p.filter(w => !fora.test(w)).join('')
  return [...new Set([x.dominio, ...[tudo, curto, x.insta.toLowerCase().replace(/[^a-z0-9]/g, '')].filter(n => n.length > 4 && n.length < 40).map(n => n + '.com.br')])].filter(Boolean)
}

/** Ponto dentro do contorno (GeoJSON Polygon ou MultiPolygon). */
export function dentro(g, lng, lat) {
  const anel = r => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, e] = r[j]; if (b > lat !== e > lat && lng < (c - a) * (lat - b) / (e - b) + a) d = !d } return d }
  return (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some(([fora, ...furos]) => anel(fora) && !furos.some(anel))
}

const so = s => limpa(s).replace(/[^a-z0-9]/g, '')
/** Índice do CRM: devolve uma função que diz se a empresa já está lá, por telefone, Instagram, nome ou lugar. */
export function indice(contatos) {
  const m = new Map(), poe = (k, v, c) => v && m.set(k + v, c)
  for (const c of contatos) { poe('t', soN(c.telefone), c); poe('t', soN(c.whatsapp), c); poe('i', limpa(c.instagram), c); poe('n', so(c.nome), c); poe('m', c.mapa, c) }
  return x => x.tel && m.get('t' + soN(x.tel)) || x.insta && m.get('i' + limpa(x.insta)) || m.get('m' + x.id) || m.get('n' + so(x.nome))
}
