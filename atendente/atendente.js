// Lê o que a empresa respondeu e escolhe a próxima mensagem. Roda no aparelho: nada do que a empresa escreveu sai do painel.
// Aprende pelos exemplos abaixo. Para ensinar um jeito novo de falar, acrescente a frase no assunto certo e rode `node --test atendente/*.mjs`.
(raiz=>{
// r = título da resposta pronta (projetos/sites, campo `respostas`); ex = como as pessoas costumam escrever
const ASSUNTOS={
 parar:{ex:['não quero','não tenho interesse','não temos interesse','sem interesse','não me interessa','não precisa','não preciso','não precisamos','no momento não','agora não obrigado','não obrigado','dispenso','não quero receber mensagem','pare de mandar mensagem','para de mandar','não mande mais','não me chame mais','me tira da lista','remove meu número','vou bloquear','vou denunciar','não gostei','não curti','não vamos querer','não é para nós','obrigado mas não','deixa pra lá','já resolvemos isso','por ora não','chega de propaganda','agora não quem sabe mais pra frente']},
 tirar:{r:'Não tenho interesse',ex:['tira do ar','tire o site do ar','apaga esse site','não autorizei','quem autorizou usar nosso nome','retire nosso nome']},
 link:{ex:['pode mandar','pode enviar','manda','manda aí','mande','me manda','envia','pode sim','claro pode mandar','quero ver','gostaria de ver','deixa eu ver','me mostra','tem algum exemplo','tem exemplo','manda o link','qual o link','quero conhecer','manda os sites','pode mostrar','tenho interesse','me interessa','fiquei interessado','me fala mais','me explica melhor','como funciona','opa manda','manda sim','gostaria de saber mais','quero saber mais','tem foto','tem portfólio','tem site seu para eu ver']},
 sim:{ex:['sim','pode','claro','ok','beleza','blz','com certeza','pode ser','quero','quero sim','bora','vamos','show','perfeito','isso','joia']},
 oi:{ex:['oi','olá','bom dia','boa tarde','boa noite','oi tudo bem','tudo bem e você','opa','pois não','em que posso ajudar','oi quem fala','fala']},
 gostei:{ex:['gostei','gostei muito','ficou lindo','ficou muito bom','muito bonito','que legal','achei bonito','achei lindo','amei','adorei','top demais','muito bom','curti','gostei mais do primeiro','gostei do segundo','bem profissional','achei o mistic mais bonito','arquipélago mais bonito','ficou show','show de bola','ficou top','ficou massa','ficou incrível','ficaram ótimos']},
 preco:{r:'Quanto custa?',ex:['quanto custa','quanto é','qual o valor','qual o preço','quanto fica','quanto sai','quanto você cobra','valores','me passa os valores','qual seria o investimento','faz um orçamento','me passa um orçamento','quanto tá','preço','é pago','é de graça','tem algum custo','quanto ficaria um site desse','quais os planos']},
 caro:{r:'Achei caro',ex:['achei caro','tá caro','muito caro','caro demais','salgado','fora do orçamento','não tenho esse dinheiro','está acima do que posso pagar','tá puxado','pesado para mim agora','não tenho verba','valor alto','sem condições agora','é muito para mim','não consigo pagar isso','não tenho como pagar','não dá para pagar esse valor','esse valor não cabe','pesou no bolso','preço pesado','achei o preço pesado']},
 desconto:{r:'Pediu desconto',ex:['tem desconto','faz desconto','consegue fazer por menos','faz mais barato','abaixa o preço','melhora esse valor','dá pra negociar','faz um precinho','qual o menor valor','faz por quanto no mínimo','faz por 500','faz por 400 reais','consigo pagar só 300','e se fosse 200','fechamos por 500']},
 mensal:{r:'Não quer mensalidade',ex:['não quero mensalidade','não quero pagar por mês','tem como sem mensalidade','por que tem mensalidade','não gosto de mensalidade','só pagar uma vez','tem que pagar todo mês','para que serve esse valor por mês']},
 classico:{r:'Quero ver o Clássico',ex:['quero ver o clássico','tem exemplo do clássico','como é o clássico','me mostra o mais barato','tem um mais simples','manda o modelo simples','como é o site comum']},
 fecharCl:{r:'Quero o Clássico, vamos fechar',ex:['quero o clássico','vamos fechar o clássico','fico com o clássico','pode fazer o clássico','vou querer o mais simples','prefiro o mais barato','não quero o cinema quero o simples','não precisa de animação quero o simples']},
 fecharCi:{r:'Quero o Cinema, vamos fechar',ex:['quero o cinema','vamos fechar','fechado','quero fazer','pode fazer o site','vamos fazer','quero contratar','pode começar','como faço para contratar','quero o animado','fico com o cinema','vamos fechar negócio','pode fazer o meu','fechou','pode tocar o projeto','fechou pode começar']},
 confirma:{ex:['confirmado','confirmo','tudo certo confirmado','qual a chave pix','me passa o pix','manda o pix','posso fazer o pix','pode mandar a chave']},
 pagou:{ex:['fiz o pix','já paguei','pix feito','segue o comprovante','comprovante','transferi','acabei de pagar','enviei o pix','mandei o pix','pix enviado','fiz o pagamento','pagamento feito']},
 paga:{r:'Como é o pagamento?',ex:['como é o pagamento','aceita cartão','parcela','dá pra parcelar','em quantas vezes','forma de pagamento','pago tudo antes','pode ser boleto','paga quando']},
 hoje:{r:'Como fazem hoje',ex:['a pessoa chama no whatsapp','chama a gente no whats','pergunta no whatsapp e a gente responde','liga aqui','eles ligam','manda mensagem e a gente responde','vem aqui na loja','passa aqui e vê','vem pessoalmente','pelo google mesmo','tá no google','vê no google maps','pergunta pra gente','a gente responde um por um','é no boca a boca','por indicação','mando foto do cardápio','a gente manda o cardápio','mando a tabela de preços','não tem como','não faz','nunca pensei nisso','pelo telefone','é só perguntar']},
 barato:{r:'Por que é mais barato?',ex:['por que é tão barato','por que tão barato','tá barato demais','por que esse preço','por que seu preço é menor','como você cobra tão pouco','qual a pegadinha','barato assim desconfio']},
 porque:{r:'Por que eu preciso de site?',ex:['por que eu preciso de site','para que serve um site','não preciso de site','não vejo necessidade de site','site não funciona mais','ninguém entra em site','qual a vantagem de ter site','o que eu ganho com isso','já tenho cliente suficiente','não vejo vantagem','não sei se vale a pena ter site','será que compensa ter site']},
 insta:{r:'Já tenho Instagram',ex:['já tenho instagram','já temos insta','a gente usa o instagram','só trabalhamos com instagram','nosso instagram já resolve','já uso o ifood','estamos no ifood','já uso whatsapp e instagram','tenho facebook','uso só o insta','só uso instagram mesmo','nosso contato é pelo instagram','atendo tudo pelo whatsapp']},
 temsite:{r:'Já temos site',ex:['já tenho site','já temos site','nós já temos um site','temos site sim','nosso site é','o site está no ar','já tem gente que faz nosso site','tenho uma pessoa que cuida do site','nosso site está em manutenção','já estão fazendo um site pra gente','agradeço mas já temos quem faça','meu sobrinho faz isso para mim','um amigo faz nosso site','já possuo um site','já possuímos site','tenho um site pronto']},
 google:{r:'Vou aparecer no Google e no ChatGPT?',ex:['vou aparecer no google','aparece no google','fica em primeiro no google','coloca no google','aparece no chatgpt','como vão achar meu site','vocês fazem seo','faz anúncio no google','impulsiona','vai aparecer nas pesquisas']},
 golpe:{r:'Quem é você? É golpe?',ex:['quem é você','é golpe','isso é golpe','como conseguiu meu número','de onde você pegou meu contato','quem te passou meu número','de qual empresa você é','vocês têm cnpj','é confiável','quem está falando','você é robô','isso é mensagem automática','é uma ia','precisa de cnpj','tem nota fiscal','de onde você é','qual seu nome','tem referência']},
 deQuem:{r:'De quem são esses sites?',ex:['de quem são esses sites','esses sites são de quem','foi você que fez mesmo','são clientes seus','esses sites são reais']},
 ramo:{r:'Você já fez site do meu ramo?',ex:['já fez site de padaria','já fez para barbearia','tem exemplo do meu ramo','tem exemplo de restaurante','já fez para salão','tem algum de loja','faz para o meu segmento','já fez para dentista','só faz de hospedagem','tem de oficina','faz site de academia','serve para petshop','serve para o meu negócio']},
 mudar:{r:'Dá pra mudar?',ex:['dá pra mudar','posso mudar as fotos','dá para trocar as cores','consigo alterar depois','posso editar','quem atualiza o site','e se eu quiser mudar o preço do cardápio','dá pra colocar meu cardápio','dá pra colocar agendamento','pode colocar minhas fotos','consigo mudar os preços depois','posso mudar depois','como faço para atualizar','se eu trocar de endereço','dá para botar agendamento online','dá para pôr meus produtos']},
 prazo:{r:'Quanto tempo demora?',ex:['quanto tempo demora','qual o prazo','fica pronto quando','em quantos dias','demora muito','entrega em quanto tempo','quando fica pronto','é rápido','quanto tempo leva','leva quanto tempo','até quando fica pronto','preciso para essa semana']},
 preciso:{r:'O que você precisa de mim?',ex:['o que você precisa de mim','o que eu tenho que mandar','precisa de fotos','o que precisa para começar','quais informações precisa','tenho que mandar o logo','não tenho logo','não tenho fotos boas','mando as fotos por aqui','por onde envio as fotos']},
 inclui:{r:'O que está incluso?',ex:['o que inclui','o que está incluso','o que vem no site','tem domínio','o domínio está incluso','quem paga a hospedagem','o endereço fica com meu nome','tem pagamento online','faz loja virtual','vende pelo site','o que tem no site','vocês fazem loja online','faz loja virtual também','dá para vender online','faz sistema de pedidos','tem email profissional']},
 vendas:{r:'Quanto eu vou vender a mais com o site?',ex:['quanto vou vender a mais','vai aumentar minhas vendas','traz cliente','dá resultado mesmo','garante resultado','quantos clientes vou ter a mais']},
 tempo:{r:'Não tenho tempo pra isso',ex:['não tenho tempo','estou sem tempo','tô na correria','muito ocupado agora','agora não posso falar','estou atendendo','estou em horário de trabalho','tá corrido aqui']},
 depois:{ex:['me chama depois','me chama mais tarde','fala comigo semana que vem','me liga amanhã','me chama na segunda','volta a falar comigo mês que vem','pode me chamar quinta','depois eu vejo','mais tarde eu olho','vou ver com calma depois','me procura depois do carnaval','vou olhar e te falo','vejo e te aviso']},
 pensar:{r:'Vou pensar',ex:['vou pensar','deixa eu pensar','preciso pensar','vou analisar','vou avaliar','te dou um retorno','qualquer coisa te chamo','vou dar uma pensada','vamos ver']},
 socio:{r:'Preciso falar com meu sócio',ex:['preciso falar com meu sócio','vou ver com meu marido','vou falar com minha esposa','tenho que ver com a dona','vou passar para o responsável','vou falar com o dono','vou encaminhar para a gerência','preciso consultar meu sócio','vou mostrar para minha sócia']},
 naosou:{r:'Não sou o responsável',ex:['não sou o dono','não sou eu que resolvo','sou só funcionário','fala com o dono','o responsável não está','quem cuida disso é outra pessoa','fale com o gerente','o número do dono é','não é comigo','sou a atendente','o proprietário só chega mais tarde','o dono não está','a dona chega às 14h','o gerente só vem amanhã','ele não está no momento','o patrão não está','aqui é a recepção','o dono viaja muito','aqui é só o atendimento']},
 engano:{r:'Número errado',ex:['número errado','não é daqui','não é mais desse número','aqui não é essa empresa','você errou o número','não conheço essa loja','fechamos a loja','a empresa fechou','não trabalhamos mais com isso','esse telefone é de outra pessoa','esse número é pessoal','é residência']},
 liga:{r:'Pode me ligar?',ex:['pode me ligar','me liga','prefiro por ligação','podemos falar por telefone','vamos marcar uma reunião','pode vir aqui','você vem até aqui','podemos conversar pessoalmente','posso te ligar']},
};
// respostas que ainda não existem no banco; se o Leo criar uma com o mesmo título, a dele vale
const TEXTOS={
 'Cumprimentou':'Oi, tudo bem? Aqui é o Leonardo, que faz sites. Quem ainda não conhece a {empresa} e quer saber o que tem e o horário, faz como hoje?',
 'Cumprimentou depois do link':'Oi, tudo bem? Conseguiu abrir o exemplo que eu te mandei? O que você achou?',
 'Gostou dos sites':'Que bom que gostou! O da {empresa} eu faria com as suas fotos, as suas cores e os seus textos.\nO que não poderia faltar no de vocês?',
 'Como é o pagamento?':'É no Pix: metade pra começar e metade na entrega, depois que você vê o site pronto. A mensalidade só começa depois do primeiro mês, que é grátis.\nFicou alguma dúvida sobre o valor?',
 'Já temos site':'Que bom, desculpe! Eu procurei e não achei. Me manda o endereço? Aí eu vejo por que ele não apareceu na minha busca e te conto.',
 'Quanto tempo demora?':'O Cinema, com animação, fica pronto em até 10 dias úteis. O Clássico, em até 5. O prazo conta depois que você me manda o logo, as fotos e as informações.\nVocês têm alguma data em mente?',
 'O que você precisa de mim?':'Só o logo, umas fotos do celular, o horário, o endereço e a lista de serviços ou o cardápio. Se faltar alguma coisa, a gente vê junto.\nVocês já têm fotos do lugar?',
 'O que está incluso?':'O site pronto pra celular e computador, com o botão do WhatsApp, 2 rodadas de ajustes e o cadastro no Google e no Bing. A mensalidade cobre o domínio, a hospedagem e até 2 alterações por mês, e o primeiro mês é grátis.\nTem alguma coisa que vocês precisam ter no site?',
 'Não sou o responsável':'Obrigado por avisar! Quem cuida disso aí? Pode mostrar esta conversa pra pessoa, ou me dizer o melhor horário pra eu falar com ela?',
 'Número errado':'Desculpe o engano! Não mando mais mensagem. Bom dia aí.',
 'Pode me ligar?':'Posso, sim! Qual é o melhor dia e horário pra você?',
 'Combinou um dia':'Combinado! Te chamo {dia}. Obrigado!',
 'Ficou para depois':'Claro, sem pressa. Que dia é mais calmo aí pra eu te chamar?',
 'Confirmou o pedido':'Fechado! Obrigado pela confiança. Já te mando a chave Pix da primeira metade, e pode ir separando o logo e as fotos.',
 'Avisou que pagou':'Obrigado! Vou conferir aqui e já te confirmo. Enquanto isso, pode me mandar o logo e as fotos.'};
const limpa=t=>(' '+t+' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/https?:\S+/g,' ').replace(/\b(vcs|voces|vc|ce|voce|tu)\b/g,'voce').replace(/\b(nao|naum|n|num)\b/g,'nao').replace(/\b(qto|qnto|qt)\b/g,'quanto').replace(/\b(ta|tah)\b/g,'esta').replace(/\bto\b/g,'estou').replace(/\b(pra|pro|p)\b/g,'para').replace(/\b(obg|obgd|obrigada|valeu|vlw)\b/g,'obrigado').replace(/\b(insta|ig)\b/g,'instagram').replace(/\b(zap|wpp|whats)\b/g,'whatsapp').replace(/\b(mto|mt)\b/g,'muito').replace(/\b(hj)\b/g,'hoje').replace(/\b(msg|msgs|mensagens)\b/g,'mensagem').replace(/\bq\b/g,'que').replace(/([a-z])\1{2,}/g,'$1').replace(/\b(\w+?)([aeiou])\2+\b/g,'$1$2').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const LEVES=new Set('o a os as um uma de do da dos das em no na e que eu me para por com se ai aqui esse essa isso seu sua meu minha'.split(' '));
function tracos(t){const p=t.split(' ').filter(Boolean),f=new Map(),soma=(k,v)=>f.set(k,(f.get(k)||0)+v);p.forEach((w,i)=>{soma('p:'+w,LEVES.has(w)?.35:1);if(p[i+1])soma('b:'+w+' '+p[i+1],.8);if(w.length>4)for(let k=0;k+4<=w.length;k++)soma('c:'+w.slice(k,k+4),.3)});return f}
const BASE=Object.entries(ASSUNTOS).flatMap(([a,x])=>x.ex.map(e=>[a,tracos(limpa(e))])),DF=new Map();
for(const [,f] of BASE)for(const k of f.keys())DF.set(k,(DF.get(k)||0)+1);
const peso=f=>{let n=0;const v=new Map();for(const [k,x] of f){const w=x*Math.log(1+BASE.length/(1+(DF.get(k)||0)));v.set(k,w);n+=w*w}return[v,Math.sqrt(n)||1]};
const PESOS=BASE.map(([a,f])=>[a,...peso(f)]);
function notas(t){const [v,n]=peso(tracos(t)),m={};for(const [a,w,k] of PESOS){let s=0;for(const [x,y] of v)if(w.has(x))s+=y*w.get(x);s/=n*k;const l=m[a]||=[];l.push(s)}
 return Object.entries(m).map(([a,l])=>{l.sort((x,y)=>y-x);return[a,l[0]*.85+(l[1]||0)*.15]}).sort((x,y)=>y[1]-x[1])}
// estas não dependem de parecer com exemplo: errar aqui é insistir com quem pediu para parar ou conversar com um robô
const PARE=/^(para|pare|parem|nao|agora nao|por ora nao|hoje nao)( por favor| obrigado| grato)?$|\b(nao (me )?(mand|envi|cham|lig|perturb|incomod)\w* mais|par[ae] de|nao (tenho|temos|tem|ha) (nenhum |mais )?interesse|sem interesse|nao me interessa|nao (estou|estamos|fiquei|ficamos) interessad\w+|me (tir|remov|exclu)\w+|(tir|remov|exclu|apag)\w+ (o )?(meu|nosso) (numero|contato)|descadastr\w+|(vou|irei) (te )?(bloquear|denunciar|processar)|spam|procon|nao quero (nada|site|receber|ver|saber|mais|nenhum|comprar|contratar|fazer)|nao quero$|nao obrigado|nao vou querer|nao vamos querer|nao curt\w+|nao faz sentido|nao e do nosso interesse|nao autoriz\w+)\b/;
const TIRA=/\b(tir|remov|apag|retir)\w+ .{0,25}(do ar|nosso nome|meu nome)\b/;
const ROBO=/(agradecemos (o |seu |sua |pelo )?(contato|mensagem)|seja (muito )?bem[- ]?vind|mensagem automatica|atendimento (automatico|virtual)|assistente virtual|(retornaremos|responderemos|entraremos em contato)|no momento (nao|estamos) .{0,30}(disponiveis|ausentes|fechad)|nosso horario de (atendimento|funcionamento)|(estamos|estou) ausente|estamos fechados|abrimos as|vai te atender|deixe (sua|uma) mensagem|atendimento (retorna|volta|inicia|comeca)|obrigad\w por (entrar em contato|sua mensagem|seu contato)|(contato|mensagem) e muito importante|como podemos (te )?ajudar|digite (o numero|a opcao|\d)|escolha uma (das )?op|estamos fora do horario|em breve (um|nossa|nosso|retorn|respond)|para (pedidos|agendar|fazer seu pedido).{0,40}(acesse|clique|link))/;
const DIAS=['domingo','segunda','terca','quarta','quinta','sexta','sabado'];
// dia combinado, em AAAA-MM-DD; hoje também nesse formato
function dia(t,hoje){const d=new Date(hoje+'T12:00Z'),mais=n=>new Date(+d+n*864e5).toISOString().slice(0,10);let m;
 if(/\bdepois de amanha\b/.test(t))return mais(2);if(/\bamanha\b/.test(t))return mais(1);
 if(m=t.match(new RegExp('\\b('+DIAS.join('|')+')\\b'))){let n=(DIAS.indexOf(m[1])-d.getUTCDay()+7)%7||7;return mais(n)}
 if(/\b(semana que vem|proxima semana|outra semana)\b/.test(t))return mais((8-d.getUTCDay())%7||7);
 if(/\b(mes que vem|proximo mes)\b/.test(t))return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,5,12)).toISOString().slice(0,10);
 if(m=t.match(/\bdaqui (a )?(\d{1,2}) dias?\b/))return mais(+m[2]);
 if(m=t.match(/\bdia (\d{1,2})\b/)){const x=+m[1];if(x<1||x>31)return'';for(let k=0;k<3;k++){const q=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+k,x,12));if(q.getUTCDate()===x&&+q>+d)return q.toISOString().slice(0,10)}}
 return''}
const TEXTO_DIA=(q,hoje)=>{const d=new Date(q+'T12:00Z'),n=Math.round((d-new Date(hoje+'T12:00Z'))/864e5);return n===1?'amanhã':(n<7?'':'dia '+d.getUTCDate()+'/'+(d.getUTCMonth()+1)+', ')+['domingo','segunda','terça','quarta','quinta','sexta','sábado'][d.getUTCDay()]};
const SEMOI=t=>t.replace(/^((oi|oii|ola|opa|bom dia|boa tarde|boa noite|tudo bem|tudo bom|amigo|leonardo|leo|obrigado) )+(?=\w)/,'');
// palavras que decidem sozinhas, para frases longe dos exemplos; valem sobre o texto já limpo, a primeira que bater ganha
const CHAVE=Object.entries({
 barato:/\b(barato demais|(tao|muito) barato|tao pouco|pegadinha)\b/,
 golpe:/\b(golpe|virus|cnpj|nota fiscal|confiavel|robo|trabalha sozinho)\b|\bquem (e|esta falando|te passou|passou|fala)\b|(conseguiu|pegou|achou) (o )?(meu|nosso)/,
 pagou:/\b(comprovante|esta pago|ja paguei|paguei)\b|\b(fiz|enviei|mandei|caiu|acabei de fazer) o (pix|pagamento)/,
 confirma:/\b(confirmad[oa]|confirmo)\b|\b(sua|tua|qual|manda|passa) (a |o )?(sua )?(chave|pix)\b|\bchave pix\b/,
 mensal:/\b(mensalidade|mensal|todo mes|por mes)\b/,
 paga:/\b(cartao|boleto|parcel\w+|divid\w+|vezes|aceita pix|forma de pagamento)\b/,
 desconto:/\b(descont\w+|precinho|mais barato|por menos|negociar|baixa\w* o (preco|valor))\b/,
 caro:/\b(caro|salgado|pesado|puxado|orcamento apertado|sem grana|sem dinheiro|carinho demais)\b|fora do (meu|nosso) orcamento|(alto|muito) para mim/,
 vendas:/\b(vender mais|mais cliente\w*|garant\w+|resultado|retorno financeiro)\b/,
 preco:/\b(preco|valor|valores|custo|custa|custaria|orcamento|cobra|cobrando|cobram|investimento|taxa)\b|\bquanto (e|fica|ficaria|sai|sairia|seria|esta)\b/,
 temsite:/\b(ja|nos|eu)? ?(tenho|temos|possuo|possuimos) (um |uma )?(site|pagina na internet|pagina)\b/,
 google:/\b(google|chatgpt|seo|pesquisas?)\b/,
 insta:/\b(instagram|facebook|ifood|rappi|marketplace)\b/,
 porque:/\bsite (hoje|nao|ja era)\b|ninguem (usa|entra|acessa|ve)|\bpara que (eu )?(serve|preciso|um site)\b|\bvantage\w+\b/,
 ramo:/\bja (fez|fizeram|fez algum|fez um|fez uns|trabalhou) .{0,12}(para|de)\b|meu (ramo|segmento|tipo de)/,
 prazo:/\b(prazo|demora|entregar|demorar|quantos dias|quanto tempo|fica pronto|voce entrega|entregam?)\b/,
 inclui:/\b(inclu\w+|dominio|hospedagem|loja (virtual|online)|email)\b/,
 mudar:/\b(mudar|trocar|alterar|editar|atualizar|colocar (as |a |o |os |um |meu |minha|meus|minhas))/,
 socio:/\b(vou|preciso|deixa eu|tenho que) (ver|falar|conversar|mostrar|repassar|passar|encaminhar|consultar|perguntar) .{0,20}(socio|socia|marido|esposa|esposo|mae|pai|irmao|irma|dono|dona|gerente|gerencia|chefe|patrao|responsavel|equipe)/,
 naosou:/\bquem (decide|cuida|resolve|ve isso|manda)\b|\bnao sou\b|\b(dono|dona|gerente|proprietario|proprietaria|responsavel|patrao|chefe) (nao|so|esta|chega|vem)\b/,
 liga:/\b(me liga|ligar|ligacao|telefone|reuniao|pessoalmente|vir aqui|vem aqui|passar aqui)\b/,
 tempo:/\b(correria|expediente|ocupad\w+|sem tempo|atendendo|trabalhando|no servico)\b/,
 link:/\b(link|portfolio|exemplos?|(ver|mostra|manda) (algum|uns|um|os|seus?) (trabalho|site)\w*|trabalhos?)\b/,
 gostei:/\b(gostei|amei|adorei|lindo|lindos|bonito|bonitos|chique|top|show|massa|incrivel|maravilhos\w+|parabens)\b/,
});
const HOJE=/\b(pergunt\w+|(liga|ligam|chama|chamam|manda|mandam|vem|vai|passa|entra) .{0,14}(aqui|la|gente|whatsapp|direct|mensagem|loja|contato)|respond(e|emos|o)|boca a boca|indicacao|(pelo|no) (google|whatsapp|telefone|direct)|mando (foto|o cardapio|a tabela))\b/,FALA=/\b(me|voce|quanto|qual|pode|podemos|quero|vou|aparec\w*|seu|sua)\b/;
const CORTE=.34,ULT={parar:1,tirar:1};
/* recebe: o que a empresa escreveu; x={viuLink, hoje}. Devolve
   {assuntos, titulos, quando, faz, ok, aviso}: faz = nada|parar|link|fechou|responde; ok=false pede que o Leo leia e escolha */
function entende(bruto,x={}){
 const tudo=limpa(bruto||''),hoje=x.hoje||new Date().toISOString().slice(0,10),sai=(faz,assuntos,titulos,o={})=>({faz,assuntos,titulos,ok:true,quando:'',aviso:'',...o});
 if(!tudo)return sai('nada',[],[],{ok:false,aviso:/\S/.test(bruto||'')?'Só veio figurinha ou emoji. Espere a pessoa escrever, ou escolha uma resposta.':''});
 if(TIRA.test(tudo))return sai('parar',['tirar'],[],{aviso:'Pediram para tirar algo do ar. Me avise para eu tirar.'});
 if(PARE.test(tudo))return sai('parar',['parar'],[]);
 if(ROBO.test(tudo))return sai('nada',['robo'],[],{aviso:'Parece a mensagem automática deles. Espere uma pessoa responder.'});
 if(/^((oi|oie|ola|opa|bom|boa|dia|tarde|noite|tudo|bem|amigo|amiga|moco|leonardo|leo|e|voce|ai) ?)+$/.test(tudo)&&/oi|ola|opa|bom|boa|tudo/.test(tudo))return sai('responde',['oi'],[x.viuLink?'Cumprimentou depois do link':'Cumprimentou']);
 const sei=aprendidas.get(tudo);if(sei&&sei!=='parar'&&sei!=='link'&&tituloDe(sei))return sai(sei==='confirma'?'fechou':sei==='engano'?'parar':'responde',[sei],[tituloDe(sei)]);
 const partes=String(bruto).replace(/(\d)\.(\d)/g,'$1$2').split(/[?!.\n;]+|,\s+(?=(?:mas|e|qual|quanto|tem|já|vc|voc))/i).map(limpa).filter(Boolean),achou=new Map();
 if(partes.some(k=>PARE.test(k)||/^mas nao( quero)?$|\bagora nao$/.test(k)))return sai('parar',['parar'],[],{ok:false,aviso:'Disseram não, mas falaram de outra coisa também. Leia antes de mandar.'});
 for(const p of partes.length>1?[...partes,tudo]:[tudo]){const [[a,n],[b,m]]=notas(SEMOI(p));const ja=aprendidas.get(p);if(ja){achou.set(ja,1);continue}if(!x.viuLink&&HOJE.test(p)&&!FALA.test(p)){achou.set('hoje',.7);continue}const ch=CHAVE.find(k=>k[1].test(p));if(ch&&!(n>=.6))achou.set(ch[0],Math.max(achou.get(ch[0])||0,ch[0]===a?Math.max(n,.6):.5));else if(n>=CORTE&&n>(achou.get(a)||0))achou.set(a,n-(n-m<.04&&b!==a?.001:0))}
 const q=dia(tudo,hoje);let l=[...achou].sort((a,b)=>b[1]-a[1]).map(k=>k[0]);
 if(l[0]==='parar'||l.includes('parar')&&l.length<3&&achou.get('parar')>.6)return sai('parar',['parar'],[],{ok:achou.get('parar')>.5});
 if(l.includes('tirar'))return sai('parar',['tirar'],[],{aviso:'Pediram para tirar algo do ar. Me avise para eu tirar.'});
 l=l.filter(a=>a!=='parar');
 if(l.includes('engano'))return sai('parar',['engano'],['Número errado']);
 const forte=l.filter(a=>!['oi','sim'].includes(a)); // cumprimento junto de pergunta não conta
 if(forte.includes('pagou'))return sai('responde',['pagou'],['Avisou que pagou'],{aviso:'Confira no banco se o Pix caiu antes de confirmar.'});
 if(forte.includes('confirma'))return sai('fechou',['confirma'],['Confirmou o pedido'],{aviso:'Mande a chave Pix você mesmo: ela não fica guardada aqui.'});
 if(q&&!forte.some(a=>['prazo','preco','fecharCi','fecharCl'].includes(a)))return sai('responde',['depois'],['Combinou um dia'],{quando:q,diaT:TEXTO_DIA(q,hoje)});
 if(!forte.length){if(l.includes('sim')||l.includes('oi')&&!x.viuLink)return l.includes('sim')&&!x.viuLink?sai('link',['link'],[]):l.includes('sim')?sai('responde',['sim'],['Gostou dos sites'],{ok:false,aviso:'Responderam só “sim”. Confira a que pergunta foi.'}):sai('responde',['oi'],['Cumprimentou']);
  if(l.includes('oi'))return sai('responde',['oi'],['Cumprimentou depois do link']);
  return sai('nada',[],[],{ok:false,aviso:'Não tenho certeza do que pediram. Escolha abaixo ou escreva.'})}
 if(forte.includes('link')&&!x.viuLink)return sai('link',['link',...forte.filter(a=>ASSUNTOS[a].r).slice(0,1)],forte.filter(a=>ASSUNTOS[a].r).slice(0,1).map(a=>ASSUNTOS[a].r));
 const us=forte.filter(a=>!(a==='gostei'&&forte.length>1)&&!(a==='fecharCi'&&forte.includes('fecharCl'))).slice(0,2),ordem=[...achou.keys()],certo=Math.max(...us.map(k=>achou.get(k)));us.sort((a,b)=>ordem.indexOf(a)-ordem.indexOf(b)); // na ordem em que perguntaram
 return sai('responde',us,us.map(tituloDe),{ok:certo>=.42,aviso:certo>=.42?'':'Confira se é isso mesmo que perguntaram.'})}
// junta os textos: o do banco ganha do daqui; com dois assuntos, só a última pergunta fica
function escreve(r,{respostas=[],empresa='',link='',nao=''}={}){
 const t=n=>(respostas.find(k=>k.p===n)?.t||TEXTOS[n]||'').replaceAll('{empresa}',empresa).replaceAll('{dia}',r.diaT||'');
 const semP=s=>s.replace(/\n?[^.!?\n]*\?\s*$/,'').trim(),l=[...(r.faz==='parar'&&!r.titulos.length?[nao]:[]),...r.titulos.map(t)];if(r.faz==='link')l.push(link);
 return l.filter(Boolean).map((s,i,a)=>i<a.length-1?semP(s)||s:s).join('\n\n')}
// frases em que o Leo trocou o assunto: [[frase, assunto]]. Valem daqui em diante
let aprendidas=new Map();
const ensina=l=>{aprendidas=new Map(l.filter(k=>ASSUNTOS[k[1]]).map(k=>[limpa(k[0]),k[1]]));PESOS.length=BASE.length;for(const [f,a] of aprendidas)PESOS.push([a,...peso(tracos(f))])};
const tituloDe=a=>({gostei:'Gostou dos sites',depois:'Ficou para depois',link:'Mostrar os sites',sim:'Gostou dos sites',oi:'Cumprimentou',pagou:'Avisou que pagou',confirma:'Confirmou o pedido'})[a]||ASSUNTOS[a]?.r||'';
raiz.Atendente={ensina,tituloDe,entende,escreve,TEXTOS,ASSUNTOS,limpa,notas};
})(globalThis);
