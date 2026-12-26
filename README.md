# Empresa do Leo

Painel com os funcionários, decisões e pendências da empresa.

Este repositório é público e guarda só a página. Os dados ficam no Supabase e só aparecem para o dono, depois do login. A chave `sb_publishable_` no código é pública por natureza: quem protege os dados são as regras do banco.

Nunca coloque aqui senhas, chaves secretas ou dados da empresa.

`banco/avisos/` guarda a parte do banco e a função `avisar`, que mandam o aviso no celular na hora de cada contato. O segredo e a chave privada nascem dentro do banco e nunca passam por aqui.
