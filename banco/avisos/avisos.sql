-- Aviso no celular na hora de cada contato.
-- A cada 5 minutos o banco procura contato com a hora marcada e, se houver, chama a função `avisar`.
create extension if not exists pg_net;
create extension if not exists pg_cron;

-- Aparelhos que recebem aviso. Só o dono lê, cadastra e tira.
create table public.aparelhos (
  endpoint text primary key check (length(endpoint) < 1000 and endpoint ~
    '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{20,30}$'),
  criado timestamptz not null default now()
);
alter table public.aparelhos enable row level security;
revoke all on public.aparelhos from anon, authenticated;
grant select, insert, update, delete on public.aparelhos to authenticated;
create policy "dono cuida dos aparelhos" on public.aparelhos for all to authenticated
  using ((select private.sou_dono())) with check ((select private.sou_dono()));

-- Um aviso por contato e horário: remarcou, avisa de novo.
create table private.avisos (
  contato text not null,
  quando text not null,
  criado timestamptz not null default now(),
  primary key (contato, quando)
);
-- `segredo` prova que a chamada veio do banco; o par vapid é criado pela função no primeiro uso.
create table private.avisos_chaves (
  unica boolean primary key default true check (unica),
  segredo text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  vapid jsonb
);
insert into private.avisos_chaves default values;
alter table private.avisos enable row level security;
alter table private.avisos_chaves enable row level security;
revoke all on private.avisos, private.avisos_chaves from public, anon, authenticated;

create function private.avisa(agora timestamptz default now()) returns integer
language plpgsql set search_path to '' as $$
declare
  ate text := to_char(agora at time zone 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI');
  de text := to_char((agora - interval '20 minutes') at time zone 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI');
  lista jsonb;
begin
  if not exists (select 1 from public.aparelhos) then return 0; end if;
  delete from private.avisos where criado < agora - interval '60 days';
  with novos as (
    insert into private.avisos (contato, quando)
    select p.id, p.dados->>'quando' from public.painel p
    where p.colecao = 'contatos' and p.dados->>'passo' in ('primeira', 'retorno', 'espera')
      and p.dados->>'quando' > de and p.dados->>'quando' <= ate
    on conflict do nothing returning contato, quando
  )
  select jsonb_agg(jsonb_build_object(
    'contato', n.contato, 'quando', n.quando, 'tag', 'contato-' || n.contato,
    'abre', '#projetos/' || (p.dados->>'projeto') || '/' || n.contato,
    'titulo', case when p.dados->>'passo' = 'espera' then 'Ver se respondeu: '
      when p.dados->>'acao' = 'ligar' then 'Hora de ligar: ' else 'Hora de mandar mensagem: ' end || (p.dados->>'nome'),
    'corpo', case when p.dados->'janela'->>1 > right(n.quando, 5)
      then 'Boa hora até ' || replace(ltrim(replace(p.dados->'janela'->>1, ':00', 'h'), '0'), ':', 'h') || '. ' else '' end
      || 'Toque para ver o que falar.'
  ) order by n.quando) into lista
  from novos n join public.painel p on p.colecao = 'contatos' and p.id = n.contato;
  if lista is null then return 0; end if;
  perform net.http_post(
    url := 'https://kphnociuavvrykqwiagv.supabase.co/functions/v1/avisar',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-segredo', (select segredo from private.avisos_chaves)),
    body := jsonb_build_object('pede', 'contatos', 'avisos', lista),
    timeout_milliseconds := 20000);
  return jsonb_array_length(lista);
end $$;
revoke all on function private.avisa(timestamptz) from public, anon, authenticated;

select cron.schedule('avisar-contatos', '*/5 * * * *', 'select private.avisa()');
-- o histórico do agendador cresce sem limite; guarda uma semana
select cron.schedule('limpa-historico-avisos', '15 6 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
