-- Fila de vendas: as empresas do Radar entram com passo "fila" e sobem aos poucos para "Falta chamar".
-- Não envia nada. Os limites ficam em projetos/sites, campo `fila`: {ligada, fases:[{de, dia, mes}]}. Vale a última fase que já começou.
-- Quem dispensa vira "sem interesse" e fica guardado: o Radar não oferece de novo. A vaga vai para a próxima da fila.
-- Pode rodar mais de uma vez sem problema.
create or replace function private.gira_fila(agora timestamptz default now()) returns integer
language plpgsql set search_path to '' as $$
declare
  l timestamp := agora at time zone 'America/Sao_Paulo';
  hoje date := l::date;
  h text := to_char(l, 'HH24:MI');
  folga text[] := array['01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-24','12-25','12-31'];
  f jsonb; fase jsonb; dia_bom date; vagas int; subiu int := 0; r record;
begin
  select dados->'fila' into f from public.painel where colecao = 'projetos' and id = 'sites';
  if (f->>'ligada')::boolean is not true then return 0; end if;

  -- sem resposta 7 dias depois do lembrete: sai sozinha (a data já vem marcada em `quando`)
  update public.painel p set dados = p.dados || jsonb_build_object('status', 'sem interesse', 'passo', 'encerrado', 'quando', '',
      'historico', coalesce(p.dados->'historico', '[]') || jsonb_build_object('em', to_char(l, 'YYYY-MM-DD"T"HH24:MI'), 'o', 'Não respondeu ao lembrete. Saiu da fila.'))
    where p.colecao = 'contatos' and p.dados->>'origem' = 'radar' and p.dados->>'passo' = 'espera'
      and p.dados->>'status' = 'contatado' and p.dados->>'quando' <> '' and left(p.dados->>'quando', 10) < hoje::text;

  -- terça a sexta, sem feriado, das 7h às 17h
  if extract(isodow from hoje) not between 2 and 5 or to_char(hoje, 'MM-DD') = any(folga) or h < '07:00' or h > '17:00' then return 0; end if;
  select x into fase from jsonb_array_elements(f->'fases') x where x->>'de' <= hoje::text order by x->>'de' desc limit 1;
  if fase is null then return 0; end if;

  -- ficou para trás? volta para hoje, sem virar atraso
  update public.painel p set dados = p.dados || jsonb_build_object('quando', hoje::text || 'T' || coalesce(nullif(p.dados->>'hora', ''), '14:30'))
    where p.colecao = 'contatos' and p.dados->>'origem' = 'radar' and p.dados->>'passo' in ('primeira', 'retorno')
      and p.dados->>'quando' <> '' and left(p.dados->>'quando', 10) < hoje::text;

  dia_bom := hoje + 1;
  while extract(isodow from dia_bom) not between 2 and 5 or to_char(dia_bom, 'MM-DD') = any(folga) loop dia_bom := dia_bom + 1; end loop;

  -- vagas = limite menos quem já foi chamado e menos quem já subiu e ainda não foi chamado
  select least((fase->>'dia')::int - count(*) filter (where c.chamado = hoje::text),
               (fase->>'mes')::int - count(*) filter (where left(c.chamado, 7) = to_char(hoje, 'YYYY-MM')))
         - count(*) filter (where c.passo = 'primeira' and c.origem = 'radar')
    into vagas from (select dados->>'contatado_em' chamado, dados->>'passo' passo, dados->>'origem' origem
                     from public.painel where colecao = 'contatos') c;
  -- quem dá para chamar por mensagem vem antes de quem só tem telefone fixo; depois, a melhor chance
  for r in select id, coalesce(nullif(dados->>'hora', ''), '14:30') hora from public.painel
    where colecao = 'contatos' and dados->>'passo' = 'fila'
    order by (dados->>'acao' = 'ligar'), (dados->>'chance')::numeric desc nulls last, (dados->>'ordem')::numeric, id
    limit greatest(vagas, 0) for update loop
    update public.painel set dados = dados || jsonb_build_object('passo', 'primeira',
      'quando', (case when r.hora > h then hoje else dia_bom end)::text || 'T' || r.hora) where colecao = 'contatos' and id = r.id;
    subiu := subiu + 1;
  end loop;
  return subiu;
end $$;
revoke all on function private.gira_fila(timestamptz) from public, anon, authenticated;
select cron.schedule('gira-fila', '*/10 * * * *', 'select private.gira_fila()');
