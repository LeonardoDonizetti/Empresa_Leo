// Manda o aviso para o celular do Leo.
// `chave`: devolve a chave pública do push. `teste`: o dono pede um aviso para o próprio aparelho.
// `contatos`: só o banco chama, com o segredo guardado em private.avisos_chaves.
import postgres from 'npm:postgres@3.4.7';
import webpush from 'npm:web-push@3.6.7';

const URL_BANCO = Deno.env.get('SUPABASE_URL')!;
const PAINEL = 'https://leonardodonizetti.github.io';
const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 2, idle_timeout: 20 });
const CORS = {
  'Access-Control-Allow-Origin': PAINEL,
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, prefer',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};
const resposta = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

type Vapid = { publicKey: string; privateKey: string };
type Aparelho = { endpoint: string; p256dh: string; auth: string };
type Aviso = { contato: string; quando: string; titulo: string; corpo: string; abre: string; tag: string };

async function chaves(): Promise<{ segredo: string; vapid: Vapid }> {
  const [c] = await sql`select segredo, vapid from private.avisos_chaves`;
  if (c.vapid) return c as { segredo: string; vapid: Vapid };
  // duas chamadas ao mesmo tempo: vale a primeira que gravou
  await sql`update private.avisos_chaves set vapid = ${sql.json(webpush.generateVAPIDKeys())} where vapid is null`;
  const [n] = await sql`select segredo, vapid from private.avisos_chaves`;
  return n as { segredo: string; vapid: Vapid };
}

async function manda(a: Aparelho, corpo: unknown, vapid: Vapid): Promise<boolean> {
  try {
    const p = webpush.generateRequestDetails(
      { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
      JSON.stringify(corpo),
      { vapidDetails: { subject: PAINEL, ...vapid }, TTL: 3600, urgency: 'high' },
    );
    const r = await fetch(p.endpoint, { method: 'POST', headers: p.headers as HeadersInit, body: p.body, signal: AbortSignal.timeout(8000) });
    await r.body?.cancel();
    // aparelho que desligou os avisos ou desinstalou o painel
    if (r.status === 404 || r.status === 410) await sql`delete from public.aparelhos where endpoint = ${a.endpoint}`;
    if (!r.ok) console.error('push', r.status);
    return r.ok;
  } catch (e) {
    console.error('push', e instanceof Error ? e.message : 'erro');
    return false;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'metodo' }, 405);
  let p: { pede?: unknown; endpoint?: unknown; avisos?: Aviso[] };
  try { p = await req.json(); } catch { return resposta({ erro: 'corpo' }, 400); }

  try {
    if (p?.pede === 'chave') return resposta({ chave: (await chaves()).vapid.publicKey });

    if (p?.pede === 'teste') {
      if (typeof p.endpoint !== 'string') return resposta({ erro: 'corpo' }, 400);
      // lê como o próprio usuário: se não for o dono, as regras do banco não devolvem nada
      const r = await fetch(URL_BANCO + '/rest/v1/aparelhos?select=endpoint,p256dh,auth&endpoint=eq.' + encodeURIComponent(p.endpoint), {
        headers: { apikey: req.headers.get('apikey') ?? '', Authorization: req.headers.get('Authorization') ?? '' },
      });
      const [a] = r.ok ? await r.json() : [];
      if (!a) return resposta({ erro: 'aparelho' }, 403);
      const foi = await manda(a, { titulo: 'Os avisos estão funcionando', corpo: 'Na hora de cada contato, você recebe um igual a este.', abre: '#projetos', tag: 'teste' }, (await chaves()).vapid);
      return foi ? resposta({ enviado: true }) : resposta({ erro: 'envio' }, 502);
    }

    if (p?.pede === 'contatos') {
      const { segredo, vapid } = await chaves();
      if (req.headers.get('x-segredo') !== segredo) return resposta({ erro: 'segredo' }, 403);
      const lista = Array.isArray(p.avisos) ? p.avisos : [];
      const aparelhos = await sql<Aparelho[]>`select endpoint, p256dh, auth from public.aparelhos`;
      let enviados = 0;
      for (const v of lista) {
        const ok = (await Promise.all(aparelhos.map((a) => manda(a, v, vapid)))).some(Boolean);
        if (ok) enviados++;
        // ninguém recebeu: libera para a próxima volta do relógio tentar de novo
        else await sql`delete from private.avisos where contato = ${v.contato} and quando = ${v.quando}`;
      }
      return resposta({ enviados });
    }
    return resposta({ erro: 'corpo' }, 400);
  } catch (e) {
    console.error('avisar', e instanceof Error ? e.message : 'erro');
    return resposta({ erro: 'interno' }, 500);
  }
});
