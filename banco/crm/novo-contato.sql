-- CRM: deixa o dono cadastrar contato novo pelo painel. Só a coleção `contatos`; o resto continua fechado.
-- Pode rodar mais de uma vez sem problema.
grant insert (colecao, id, dados) on public.painel to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'painel' and policyname = 'dono cria contato') then
    create policy "dono cria contato" on public.painel for insert to authenticated
      with check ((select private.sou_dono()) and colecao = 'contatos');
  end if;
end $$;
