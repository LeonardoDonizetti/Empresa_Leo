// Lê os lugares da Overture Maps direto do depósito público deles (arquivos Parquet), só o pedaço da área pedida.
import { asyncBufferFromUrl, parquetMetadataAsync, parquetReadObjects } from 'hyparquet'
import { decompress } from 'fzstd'

const BASE = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
const AVISA = 40, MAX_BLOCOS = 260 // cada bloco tem uns 12 mil lugares e 1,2 MB
const compressors = { ZSTD: entrada => decompress(entrada) }
const pega = async (u, o) => { const r = await fetch(u, o); if (!r.ok) throw new Error('fonte ' + r.status); return r }

// a Overture troca a edição todo mês e apaga as antigas: o endereço é sempre descoberto na hora
let edicao
const achaEdicao = () => edicao ||= (async () => {
  const tags = (x, n) => [...x.matchAll(new RegExp(`<${n}>([^<]+)</${n}>`, 'g'))].map(m => m[1])
  const pastas = tags(await (await pega(BASE + '?list-type=2&prefix=release/&delimiter=/')).text(), 'Prefix').filter(p => /^release\/\d/.test(p)).sort()
  const pasta = pastas.at(-1), x = await (await pega(BASE + '?list-type=2&prefix=' + pasta + 'theme=places/type=place/')).text()
  const nomes = tags(x, 'Key'), tam = tags(x, 'Size').map(Number)
  const arquivos = await Promise.all(nomes.map(async (k, i) => {
    const fim = new TextDecoder('latin1').decode(await (await pega(BASE + k, { headers: { Range: `bytes=${tam[i] - 12000}-${tam[i] - 1}` } })).arrayBuffer())
    const b = fim.match(/"bbox": ?\[([^\]]+)\]/)?.[1].split(',').map(Number)
    return { url: BASE + k, tam: tam[i], caixa: b }
  }))
  return { nome: pasta.split('/')[1].slice(0, 10), arquivos }
})().catch(e => { edicao = null; throw e })

const cruza = (b, a) => !b || b[0] <= a[2] && b[2] >= a[0] && b[1] <= a[3] && b[3] >= a[1]

// o índice de cada arquivo tem 3 MB e não muda: fica guardado no navegador
const abertos = {}
const abre = a => abertos[a.url] ||= (async () => {
  const f = await asyncBufferFromUrl({ url: a.url, byteLength: a.tam }), C = globalThis.caches && await caches.open('radar-indice').catch(() => null)
  const file = { byteLength: a.tam, async slice(i, j) {
    if (!C || (j ?? a.tam) < a.tam) return f.slice(i, j)
    const k = a.url + '?de=' + i, tem = await C.match(k); if (tem) return tem.arrayBuffer()
    const d = await f.slice(i, j); for (const v of await C.keys()) if (!v.url.includes(a.url.split('/')[4])) await C.delete(v)
    await C.put(k, new Response(d.slice(0))).catch(() => {}); return d
  } }
  const metadata = await parquetMetadataAsync(file); let linha = 0
  const blocos = metadata.row_groups.map(g => {
    const e = n => g.columns.find(c => c.meta_data.path_in_schema.join('.') === 'bbox.' + n).meta_data.statistics, n = Number(g.num_rows), de = linha; linha += n
    return { de, ate: linha, caixa: [e('xmin').min_value, e('ymin').min_value, e('xmax').max_value, e('ymax').max_value] }
  })
  return { file, metadata, blocos }
})().catch(e => { delete abertos[a.url]; throw e })

const COLUNAS = ['confidence', 'websites', 'emails', 'socials', 'phones', 'brand', 'addresses', 'names', 'operating_status', 'basic_category', 'taxonomy', 'bbox']

/** Lugares dentro da caixa [oeste, sul, leste, norte], já passados por `usa` (null descarta). `anda(feitos, total)` informa o progresso. Área grande só com `tudo`. */
export async function lugares(caixa, anda, usa, tudo, vale = () => true) {
  const ed = await achaEdicao(), alvos = []
  for (const q of await Promise.all(ed.arquivos.filter(a => cruza(a.caixa, caixa)).map(abre))) for (const b of q.blocos) if (cruza(b.caixa, caixa)) alvos.push([q, b])
  if (alvos.length > MAX_BLOCOS) throw new Error('grande')
  if (alvos.length > AVISA && !tudo) throw Object.assign(new Error('confirma'), { mb: Math.ceil(alvos.length * 1.2 / 10) * 10 })
  let feitos = 0; anda(0, alvos.length); const sai = []
  const fila = alvos.slice(), trabalha = async () => { for (let x; vale() && (x = fila.shift());) {
    const [q, b] = x
    for (const l of await parquetReadObjects({ file: q.file, metadata: q.metadata, compressors, rowStart: b.de, rowEnd: b.ate, columns: COLUNAS })) {
      const lng = l.bbox.xmin, lat = l.bbox.ymin
      if (lng >= caixa[0] && lng <= caixa[2] && lat >= caixa[1] && lat <= caixa[3]) { const x = usa(l, lng, lat); if (x) sai.push(x) }
    }
    if (vale()) anda(++feitos, alvos.length)
  } }
  await Promise.all([1, 2, 3, 4].map(trabalha))
  return { edicao: ed.nome, lista: sai }
}
