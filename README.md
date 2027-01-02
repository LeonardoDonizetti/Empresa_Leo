# Empresa do Leo

Painel com os funcionários, decisões e pendências da empresa.

Este repositório é público e guarda só a página. Os dados ficam no Supabase e só aparecem para o dono, depois do login. A chave `sb_publishable_` no código é pública por natureza: quem protege os dados são as regras do banco.

Nunca coloque aqui senhas, chaves secretas ou dados da empresa.

`banco/avisos/` guarda a parte do banco e a função `avisar`, que mandam o aviso no celular na hora de cada contato. O segredo e a chave privada nascem dentro do banco e nunca passam por aqui.

`radar/` é a aba Radar, que acha empresas sem site no mapa. Edite os arquivos de `radar/fonte/` e gere o `radar/radar.js` com `npm install`, `npm run teste` e `npm run monta` dentro dessa pasta. Ao mudar, aumente o `?v=` do `radar/radar.js` no `index.html`. Os lugares vêm da Overture Maps na hora da busca, e nenhum dado de empresa fica neste repositório.

`atendente/` lê o que a empresa respondeu e deixa a próxima mensagem pronta na aba Respostas do contato. Roda no aparelho, sem serviço pago e sem mandar a conversa para fora, e só o dono envia. Para ensinar um jeito novo de falar, acrescente a frase em `ASSUNTOS`, rode `node --test atendente/*.mjs` e aumente o `?v=` no `index.html`. Os textos do banco valem sobre os do arquivo.
