# PROGRESSO — Qual a Boa

> Arquivo de controle do projeto. Deve ser lido no início de cada sessão e atualizado ao final de cada etapa.
> Última atualização: 2026-10-20

---

## Status atual

- **Modo rápido desde 2026-12-20:** o Claude faz tudo (comandos, commits, push) e emenda as etapas. Ver `CLAUDE.md`.
- **Fase:** ✅ Etapa 11 concluída (2026-12-20): **todas as etapas do plano estão prontas.** Próximos passos possíveis: títulos secretos (aguarda a lista do usuário), ajustes de conquistas/números que o usuário vai definir, e a lista 📌 "antes de publicar" (desligar `is_tester`, tirar o Instagram de teste).
- **Visual minimalista (2ª versão, 2026-12-20): mapa aprovado pelo usuário no iPhone.** A tela de perfil (ele mandou o print da página do local) está "ok por enquanto", mas ele quer melhorar depois. O usuário **rejeitou** a versão "pôster + mapa vivo" (amarelo/laranja/vermelho "parecia McDonald's", números quadrados no mapa, mapa espremido entre faixas, letras cortadas em cima). Não voltar a ela.
  - Regra: nada de cor forte. Preto neutro, branco e cinza; a única cor é um verde suave (#9FDCC2) = "está rolando agora". Fonte do próprio celular, sem caixa alta, cantos redondos. Tudo em `mobile/src/constants/theme.ts`.
  - O corte das letras vinha da fonte Anton com altura de linha pequena; Anton e Archivo foram removidas.
  - Mapa em tela cheia (`mutedStandard` do Apple Maps, menos cor), com marca e filtros flutuando. Marcador = bolinha com o ícone da categoria e anel (`VenueMarker`/`VenueAvatar`); parado = ponto cinza. Sem números. Tocar num local mostra ele na gaveta (saiu o balão branco). O filtro vale para o mapa e para a lista.
  - Movimento = três barrinhas tipo sinal de celular (`HeatBar`). A lista não tem mais numeração.
  - Abas: **Mapa · + · Perfil**. O "+" abre `app/postar/index.tsx` ("Onde você está?") e depois `postar/[venueId]`. O servidor continua conferindo os 100 m.
  - Ícone e splash refeitos (anel verde + barrinhas brancas).
  - Na web (só desenvolvimento) os marcadores aparecem num fundo liso, para testar o toque.
  - Testes: `tsc` ✅, 134 ✅, export iOS ✅; telas conferidas no navegador. Mapa nativo visto no iPhone pelo usuário ✅.
  - Se o `tsc` reclamar da rota `/postar`, rode `npx expo customize tsconfig.json` (o servidor de desenvolvimento às vezes gera os tipos de rota errados).
  - ⚠️ Os prints e o GIF do README (`docs/media/`) ainda são do visual antigo: refazer depois que o usuário aprovar no iPhone.
  - Ideia guardada para depois: fotos nos posts (exige Storage no Supabase).
- **Conta de estabelecimento + post só com o local aberto (2026-12-20) ✅ testado pelo usuário no iPhone.**
  - **Local fechado = post bloqueado**, conferido no servidor (`private.is_venue_open`, erro `VENUE_CLOSED`) e no app (botão travado na página do local, cadeado na lista de postar). Vale também para a conta de teste. Local sem nenhum horário cadastrado não bloqueia. Posts feitos antes de fechar continuam aparecendo até completar 2 h.
  - **Estabelecimento** = conta normal que administra um local (`venue_managers`). A pessoa toca em "Este local é seu?" no fim da página do local e manda um contato (`venue_claims`, até 3 pedidos em análise). A equipe confere e aprova no SQL Editor:
    - ver pedidos: `select c.id, v.name, p.username, c.message, c.created_at from public.venue_claims c join public.venues v on v.id = c.venue_id join public.profiles p on p.id = c.user_id where c.status = 'pending' order by c.created_at;`
    - aprovar: `select private.approve_venue_claim('ID-DO-PEDIDO');`
    - recusar: `update public.venue_claims set status = 'rejected' where id = 'ID-DO-PEDIDO';`
    - tirar o acesso: `delete from public.venue_managers where venue_id = '...' and user_id = '...';`
  - **Foto:** quem administra vê "Escolher foto / Trocar foto / Remover" na página do local. A foto (512 px, JPEG, até 1 MB, sem os dados de localização) fica no bucket público `venue-photos/<id do local>/` e troca o ícone na bolinha (`venues.photo_path`). Sem foto, continua o ícone.
  - Testes: 28 checagens no banco com tudo desfeito ✅ (horários na virada do dia, estranho não envia nem troca foto, dono não mexe em outro local, pedidos e donos invisíveis para os outros); advisor sem avisos novos além das funções `security definer` de propósito; `tsc` ✅, 147 testes ✅, export iOS ✅; telas conferidas no navegador.
  - A conta `breno` administra o Lua Roxa Club, para teste. 📌 Tirar antes de publicar.
- **Conta de estabelecimento separada + horário editável (2026-12-20), aguardando o teste no iPhone.**
  - No cadastro a pessoa escolhe "Quero sair" ou "Tenho um local" (`profiles.account_type` = `person`/`venue`; não muda depois). Contas antigas = `person`.
  - Conta `venue`: Perfil > "Encontrar meu local" > pedido > aprovação da equipe. Só ela pode pedir (`NOT_VENUE_ACCOUNT`). Não tem pontos nem títulos e **não posta de graça** (`VENUE_ACCOUNT_CANNOT_POST`, trigger em `posts`).
  - Quem administra muda o horário da semana (`set_venue_hours`; exige pelo menos 1 dia aberto).
  - Testes: 19 checagens no banco com tudo desfeito ✅, advisor só com os avisos de propósito.
- **PLANO, ainda não feito: Google, plano mensal e story pago (pedido do usuário em 2026-12-20).**
  - **Horário do Google:** a Places API não deixa guardar o horário, só o `place_id`. Caminho: buscar na hora, mostrar como sugestão com o crédito "Google Maps", e o dono confere e salva. Alternativa a avaliar: Perfil da Empresa no Google (o dono autoriza os próprios dados). Custo: 1.000 buscas grátis por mês, depois US$ 20 por 1.000 (Place Details Enterprise). Precisa de conta no Google Cloud com cartão (só o usuário cria). Só serve com lugares reais.
  - **Proposta de cobrança:** plano único de R$ 20/mês por local (foto, horário e stories). Local que não paga continua no mapa, só sem administração: sem os lugares, o app perde a graça para as pessoas.
  - **Story do estabelecimento:** com o selo "Publicidade", fora do medidor de movimento.
  - **Burlar com conta de pessoa:** não dá para impedir 100%. O que segura: 100 m, 2 posts a cada 2 h, sem foto e sem selo. Com o plano, o que se paga é a administração, que conta de pessoa não tem.
  - **Apple:** anúncio vendido e exibido no mesmo app exige compra dentro do app (regra 3.1.3(g)), com comissão. No Brasil as regras mudaram em 2026: conferir a tabela oficial antes de fechar o preço. Publicar exige conta paga de desenvolvedor.
- **Stories com foto + cadastro do próprio estabelecimento (telas prontas em 2026-12-21), aguardando o teste no iPhone.** Substitui o plano acima e o "Encontrar meu local".
  - **Pronto no servidor** (migrações 20 e 21; 33 checagens com tudo desfeito ✅): `register_venue` (nome, tipo, endereço, CNPJ obrigatório, inclusive o novo com letras; 1 local por conta), local só aparece com a mensalidade em dia (`venues.active_until`; null = local da equipe), foto no post da pessoa (`create_post` com `p_photo_path`, some em 2 h), story da casa (`create_venue_story`, 24 h, até 10 por dia, só em dia), `delete_story`, `report_story` (3 denúncias = sai do ar), bucket privado `stories`.
  - **Pronto no app:** cadastro só com e-mail e senha (o banco cria um nome provisório) e os serviços `photos.ts`, `stories.ts`, `registerVenue`, `updateUsername`, `lib/cnpj.ts`.
  - **Telas prontas (2026-12-21):**
    - Pessoa: "Tirar foto" na tela de postar (só câmera, `PhotoField`); a foto vira story na página do local (`StoryStrip`) e abre em tela cheia (`story/[venueId]`: 6 s por foto, tocar avança/volta, "..." apaga o próprio ou denuncia o dos outros). Apagar também remove o arquivo.
    - Dono: "Postar story" na página do local (câmera ou galeria, legenda), com o selo "Publicidade". Com story no ar, o local ganha anel branco no mapa mesmo sem posts, e a lista mostra "Story do local · Publicidade".
    - Cadastro (`estabelecimento/cadastro`): abre sozinho para conta de estabelecimento sem local; dados → endereço procurado pelo próprio celular (`geocodeAddress`, sempre em Belo Horizonte) → o dono arrasta o mapa até o pino (`PinMap`) → tela da mensalidade.
    - Mensalidade (`estabelecimento/mensalidade/[venueId]`): R$ 20, situação e data; avisa que o pagamento pelo app ainda não existe.
    - Perfil: tocar no nome troca o nome.
  - Testes: `tsc` ✅, 181 testes ✅, export iOS ✅, telas conferidas no navegador com dados de mentira. **Falta no iPhone:** câmera e galeria de verdade, envio da foto, busca do endereço e arrastar o pino. Dá para testar os dois lados com a conta `breno` (pessoa que administra o Lua Roxa Club), menos o cadastro, que pede uma conta nova em "Tenho um local".
  - **Pagamento ainda não existe.** Enquanto isso, a equipe libera 30 dias com `select private.extend_venue('ID-DO-LOCAL');`.
  - Pendência: apagar do armazenamento as fotos vencidas (já ficam invisíveis).
- **Supabase:** projeto `qual-a-boa` (ref `lgjgkktlmwkjhpwpckxd`, região São Paulo, plano gratuito, org "CRM de Compras Experimental"). Migrações em `supabase/migrations/`. Chaves em `mobile/.env` (fora do Git; modelo em `mobile/.env.example`). No outro PC, recriar o `.env` pelo painel do Supabase (Settings > API).
- ⚠️ Plano gratuito pausa o projeto após ~7 dias sem uso: reativar no painel se o app parar de carregar.
- **Pasta do projeto:** `Documentos\Qual a Boa`
- **Repositório:** https://github.com/BrenoFMoreira/qual-a-boa (público, branch `main`)
- **Ambiente do usuário:** Windows 11 (usa o Prompt de Comando/cmd); Node.js v24.21.0; Git 2.56.0; VS Code; iPhone com Expo Go (SDK 58) e login na conta Expo; terminal do VS Code (PowerShell)

---

## Stack (✅ aprovada em 2026-09-30 — opção A)

| Camada | Escolha | Por quê |
|---|---|---|
| App mobile | **React Native + Expo**, com **TypeScript** | Gera app nativo para Android e iOS com um só código; testa no celular pelo app Expo Go, sem instalar Android Studio/Xcode; TypeScript avisa erros antes de rodar |
| Backend | **Supabase** (API gerada automaticamente + funções no banco) | Login, API e banco prontos; ainda assim aprendemos HTTP, SQL e segurança de verdade |
| Banco de dados | **PostgreSQL** (dentro do Supabase) | Banco relacional padrão de mercado; SQL é conhecimento que vale para qualquer empresa |
| Segurança dos dados | **RLS** (Row Level Security) do Postgres | Regras de "quem pode ler/escrever o quê" ficam no próprio banco |
| Testes | **Jest** + **React Native Testing Library** (app); testes SQL para as funções do banco | Ferramentas padrão do ecossistema |
| Versionamento | **Git** + **GitHub** | Portfólio e histórico do projeto |

Alternativas consideradas: Flutter + Firebase; Kotlin/Swift nativos + backend próprio (Node.js + Express + PostgreSQL). Ver justificativa na conversa de planejamento.

---

## MVP (Produto Mínimo Viável)

**Dentro do MVP:**
1. Cadastro e login com e-mail e senha; perfil com nome de usuário.
2. Lista de locais (bares/baladas) de uma cidade, cadastrados por nós (seed).
3. Feed "Qual a boa agora": locais ordenados por quantidade de posts ativos.
4. Post "tá rolando" num local: nível de animação (1–3) + comentário curto opcional.
5. Posts expiram automaticamente depois de 2 horas.
6. Check-in com geolocalização: o post só vale se o usuário estiver a até 100 m do local. Localização lida **só no momento do post**, nunca em segundo plano, e as coordenadas **não são salvas**.
7. Gamificação: pontos por check-in, níveis, streak semanal, títulos desbloqueáveis ("rei da noite", "rainha baladeira", "inimigo do fim") e **títulos secretos (easter eggs)**.
8. Tela de perfil com pontos, nível, streak e título escolhido.
9. **Mapa** com os locais e indicação de quais estão "rolando" (adicionado pelo usuário em 2026-09-30; solução gratuita).

**Fora do MVP (futuro):** fotos nos posts, seguir amigos, comentários, notificações push, atualização em tempo real, usuários cadastrando locais, estabelecimentos pagando para postar, publicação nas lojas.

### Regras de negócio (✅ decididas em 2026-09-30)
- [x] Duração do post: **2 horas**.
- [x] Raio do check-in: **100 metros**.
- [x] Streak: **semanal** (semanas seguidas com pelo menos 1 check-in válido).
- [x] Anti-spam: **no máximo 2 posts por local a cada 2 horas, por usuário**.
- [x] Cidade dos locais de exemplo: **Belo Horizonte (MG)**.
- [x] Categorias (2026-12-20): bar, balada, boteco, **pub/cervejaria** e **casa de shows**.
- [x] **Rainha baladeira** (2026-12-20): check-in em 5 lugares diferentes de **qualquer** categoria. Na Etapa 9, contar os locais distintos com post do usuário, incluindo os posts já existentes (o usuário já tinha 5 locais em 2026-12-20 e esperava ganhar o título).
- [x] Títulos: o usuário **escolhe** qual exibir entre os que já desbloqueou. Além dos títulos por nível, haverá **títulos secretos (easter eggs)** desbloqueados por ações específicas. A lista de easter eggs será definida pelo usuário antes da Etapa 9.

### Decisão técnica: mapa gratuito
- Biblioteca: `react-native-maps`. Funciona no Expo Go durante o desenvolvimento, sem custo.
- Para um app instalável próprio, há duas opções gratuitas: Google Maps SDK (uso em apps mobile sem cobrança, mas exige conta no Google Cloud com cartão cadastrado) ou MapLibre + mapas do OpenStreetMap (sem cartão, mas com configuração mais complexa). A escolha fica para a Etapa 10.

---

## Etapas do MVP

| # | Etapa | Conceitos principais | Agentes/ferramentas | Status |
|---|---|---|---|---|
| 0 | Preparação do ambiente (Node, Git, VS Code, Expo Go, conta GitHub, repositório) | terminal, Git, dependências | — | ✅ Concluída (2026-10-02) |
| 1 | Criar o app Expo e rodar no celular; estrutura de pastas | projeto JS/TS, arquivos, componentes | Plan, revisão | ✅ Concluída (2026-10-18) |
| 2 | Navegação e telas com dados falsos (Feed, Local, Perfil) | componentes, props, estado, listas | Plan, testes, revisão | ✅ Concluída (2026-12-20) |
| 3 | Banco de dados: projeto Supabase, tabela de locais, seed | banco relacional, tabelas, SQL, migrações, RLS | Plan, segurança, revisão | ✅ Concluída (2026-12-20) |
| 4 | Conectar o app ao banco: listar locais reais | API, HTTP, requisição, async/await, variáveis de ambiente | Plan, testes, revisão | ✅ Concluída (2026-12-20) |
| 5 | Cadastro, login e perfil | autenticação, sessão, tokens, RLS por usuário | Plan, segurança, testes, revisão | ✅ Concluída (2026-12-20) |
| 6 | Postar "tá rolando" + expiração + feed ranqueado | relacionamentos (chave estrangeira), datas, consultas com filtro | Plan, segurança, testes, revisão | ✅ Concluída (2026-12-20) |
| 7 | Check-in com geolocalização (validação no servidor) | permissões, cálculo de distância, função no banco, privacidade | Plan, segurança, testes, revisão | ✅ Concluída (2026-12-20) |
| 8 | Gamificação I: pontos e níveis | regras de negócio no servidor, triggers | Plan, testes, revisão | ✅ Concluída (2026-12-20) |
| 9 | Gamificação II: streak, títulos e tela de perfil | lógica com datas, desbloqueios | Plan, testes, revisão | ✅ Concluída (2026-12-20) |
| 10 | Mapa com os locais e quais estão "rolando" | bibliotecas nativas, coordenadas, marcadores | Plan, revisão | ✅ Concluída (2026-12-20) |
| 11 | Polimento para portfólio: loading/erros, visual, README com prints e GIF + **página/deep link de confirmação de e-mail** (ver pendência) | UX, documentação | revisão | ✅ Concluída (2026-12-20) |

---

## Registro

### Etapas concluídas
- **Etapa 0 — Preparação do ambiente (2026-10-02):** ferramentas verificadas; Git configurado (nome e e-mail); repositório criado com `git init -b main`; arquivos `.gitignore`, `README.md`, `CLAUDE.md` e `PROGRESSO.md` criados; primeiro commit (`cf4f704`) enviado ao GitHub.
- **Etapa 1 — App Expo rodando no iPhone (2026-10-18):** projeto criado em `mobile/` com `create-expo-app` (template `default@sdk-57`, sem git aninhado, `--no-agents-md`); exemplo removido com `reset-project`; `app.json` com nome "Qual a Boa", slug `qual-a-boa` e scheme `qualaboa`; tela inicial (`src/app/index.tsx`) e layout com `Stack` sem cabeçalho (`src/app/_layout.tsx`).

- **Etapa 2 — Telas com dados falsos (2026-12-20):** navegação com abas (Agora/Perfil) e tela do local; tipos, constantes, lógica pura (`posts`, `ranking`, `format`), mocks de BH, services com atraso simulado; feed ranqueado (FlatList + VenueCard + VibeIndicator), tela do local com posts ativos, perfil com pontos/nível/streak e títulos (secretos aparecem como "???").
- **Etapa 3 — Banco (2026-12-20):** projeto Supabase criado; tabela `venues` (uuid, enum de categoria, checks de lat/long, `unique(name, address)`); RLS com leitura pública e nenhuma escrita pelo app; seed com os 8 locais fictícios de BH.
- **Etapa 4 — App lê o banco (2026-12-20):** `@supabase/supabase-js` instalado; cliente em `src/lib/supabase.ts` (lê o `.env`); `services/venues.ts` busca os locais no Supabase; posts seguem falsos até a Etapa 6, ligados aos ids reais pelo nome do local; telas de feed e local ganharam estado de erro ("Não deu para carregar"); id inválido na URL vira "Local não encontrado" sem consultar o banco.
- **Etapa 5 — Contas (2026-12-20):** tabela `profiles` criada por trigger no cadastro (nome vem de `options.data.username`); RLS: leitura pública, cada um edita só o próprio perfil e só `username`/`selected_title_id` (pontos/nível/streak só pelo servidor); função `is_username_available`. App: sessão salva no aparelho (AsyncStorage), `AuthContext`, rotas protegidas com `Stack.Protected` (sem login → `/login`), telas Entrar e Criar conta com validação e erros em português, perfil lido do banco e botão "Sair da conta". Confirmação de e-mail está LIGADA (padrão do Supabase): após o cadastro, o app pede para confirmar pelo link do e-mail.
- **Etapa 6 — Posts reais (2026-12-20):** tabela `posts` (FK para venues e profiles, vibe 1–3, comentário até 140); leitura pública; app não escreve direto na tabela: só pela função `create_post` (SECURITY DEFINER), que exige login, confere o local, define `created_at`/`expires_at` (+2 h) no servidor e barra o 3º post no mesmo local em 2 h (com trava contra toques duplos). App: `services/posts.ts` (posts ativos com o nome de usuário), feed e tela do local com posts reais e recarregando ao voltar, botão "🔥 Tá rolando? Conta aí" que abre a tela de postar (nível de animação + comentário com contador). Posts falsos (`mock-posts.ts`, `mock-delay.ts`) removidos.
- **Etapa 7 — Check-in por localização (2026-12-20):** `create_post` agora recebe latitude/longitude, calcula a distância até o local (função `distance_meters`, haversine) e recusa acima de 100 m com `TOO_FAR:<metros>`; as coordenadas não são gravadas (não existe coluna). Coluna `profiles.is_tester` (só o servidor liga) pula o raio para testar com os locais fictícios. App: `expo-location` (permissão "durante o uso", texto em `app.json`), `services/location.ts` lê a posição uma única vez ao tocar em "Postar"; mensagens "Você está a 850 m daqui…", permissão negada com atalho para os Ajustes.
- **Ajuste (2026-12-20):** categorias `pub` e `show` no banco (enum) e no app ("Pub / cervejaria", "Casa de shows"); 4 locais fictícios novos (2 pubs, 2 casas de shows) → 12 locais. Etapa 7 testada no iPhone pelo usuário ✅ (postou em 5 locais; o título não liberou porque títulos só funcionam na Etapa 9).
- **Etapa 8 — Pontos e níveis (2026-12-20):** regras em tabelas (configuráveis sem mexer no app): `game_settings.points_per_checkin` = 10 e `levels` com 7 níveis provisórios (0 Novato da noite, 50 Rolezeiro, 150 Figurinha carimbada, 300 Dono do rolê, 500 Lenda da noite, 800 Inimigo do fim, 1200 Patrimônio de BH). Gatilho `award_checkin_points` (após cada post) soma os pontos e recalcula o nível; leitura pública, escrita só pelo servidor. Pontos de quem já tinha posts foram recalculados (breno: 6 posts → 60 pts, nível 2). App: perfil mostra o nome do nível, barra de progresso e "Faltam X pontos para o nível N", e recarrega ao abrir a aba.
- **Como mudar as regras de pontuação (SQL Editor do Supabase):** `update public.game_settings set value = 15 where key = 'points_per_checkin';` · `update public.levels set min_points = 80, name = 'Novo nome' where level = 2;` (mudar pontos por post não recalcula o passado).
- **Etapa 9 — Streak e títulos (2026-12-20):** streak semanal (semana de segunda a domingo, horário de BH) atualizada a cada post; campo calculado `current_streak` mostra 0 se a pessoa ficou mais de uma semana sem postar. Catálogo `titles` configurável (`rule_type`: `level`, `distinct_venues`, `streak`, `late_checkin`, `reserved`) com 4 títulos provisórios — Rainha baladeira (5 lugares diferentes), Rei da noite (nível 3), Inimigo do fim (post entre 3h e 6h), Fiel ao rolê (4 semanas seguidas) — e 2 vagas secretas reservadas. Desbloqueio automático a cada post (`evaluate_titles`), gravado em `user_titles`. Título exibido só muda pela função `select_title`, que confere o desbloqueio (resolve o aviso da Etapa 5); título secreto fica invisível na API até ser desbloqueado. Posts antigos recalculados: breno ganhou **Rainha baladeira**. App: perfil com títulos e streak reais, toque escolhe/tira o título, aviso "Existem títulos secretos…". `mock-profile.ts` removido.
- **Como mudar títulos (SQL Editor):** `update public.titles set rule_value = 8, description = 'Fez check-in em 8 lugares diferentes' where id = 'rainha-baladeira';` · novo título: `insert into public.titles (id, name, description, secret, rule_type, rule_value, sort_order) values ('id-novo', 'Nome', 'Descrição', false, 'level', 5, 50);` · easter egg: trocar `secreto-1` para a regra desejada (se precisar de regra nova, o Claude acrescenta um `rule_type`). Mudanças valem a partir do próximo post de cada usuário.
- **Etapa 10 — Mapa (2026-12-20):** aba "Mapa" (entre "Agora" e "Perfil") com `react-native-maps` (vem no Expo Go; no iPhone usa o Apple Maps, sem custo e sem chave). Um marcador por local, colorido pelo movimento das últimas 2 h (cinza parado 💤, amarelo de boa, laranja animado, vermelho bombando, com "🔥 N" posts); legenda no topo; tocar no marcador mostra nome, categoria, bairro e atividade, e tocar no balão abre o local. Recarrega ao abrir a aba. A posição do usuário **não** aparece no mapa (regra: localização só na hora de postar). Na versão web (só para desenvolver) aparece uma lista com as mesmas cores (`VenueMap.web.tsx`). Lógica pura em `src/lib/map.ts`.
- **Extra pedido pelo usuário — horário e Instagram dos locais (2026-12-20):** tabela `venue_hours` (um intervalo por dia; fechar ≤ abrir = vira a madrugada) e coluna `venues.instagram` (só o @, validado). Horários de exemplo inventados por categoria; **Instagram vazio nos 12 locais fictícios** (inventar um @ poderia apontar para a conta real de alguém) — o botão só aparece quando há @ cadastrado. App: aviso "🟢 Aberto agora · fecha às 01:00", "⚠️ Fecha em 25 min (às 00:00)" (falta ≤ 1 h) ou "🔴 Fechado · abre amanhã às 17:00" no card do feed, no balão do mapa e na página do local; a página também mostra a tabela da semana e o botão "📸 @perfil · ver no Instagram". Cálculo em `src/lib/hours.ts` (horário de BH = UTC−3 fixo).
- **Como cadastrar (SQL Editor):** `update public.venues set instagram = 'perfil_do_bar' where name = 'Nome do Bar';` · horário: `insert into public.venue_hours (venue_id, weekday, opens_at, closes_at) select id, 5, '18:00', '02:00' from public.venues where name = 'Nome do Bar' on conflict (venue_id, weekday) do update set opens_at = excluded.opens_at, closes_at = excluded.closes_at;` (weekday: 0 = domingo … 6 = sábado).
- **Extra — "Como chegar" (2026-12-20):** botão na página do local; no iPhone abre um menu com Waze, Apple Maps e Google Maps (no Android, Waze e Google Maps; na web, direto o Google Maps). Usa links https universais (`src/lib/directions.ts`): abrem o app se estiver instalado, senão o navegador; sem permissão nem configuração extra. Testes: 3 de links, total 110 ✅; export iOS ✅. Falta o teste no iPhone.
- **Extra — localização mais rápida (2026-12-20):** a tela de postar começa a buscar a localização ao abrir (enquanto a pessoa escolhe o clima) e, no "Postar", usa esse resultado se tiver até 2 min; se falhou ou ficou velho, lê de novo. Além disso, se o iPhone já tem uma posição de até 30 s com precisão de 50 m ou melhor, ela é usada na hora. Continua sem salvar nada e sem segundo plano. Testes: 112 ✅; export iOS ✅. Falta sentir a diferença no iPhone.
- **Instagram de teste:** o Lua Roxa Club está com o @ pessoal do usuário (só no banco, não em migração). 📌 Apagar antes de publicar: `update public.venues set instagram = null where name = 'Lua Roxa Club';`
- **Etapa 11 — parte 1 (2026-12-20):** ícone próprio (pino de mapa lilás com chama, fundo roxo; gerado por script Python/PIL — `icon.png`, ícone adaptativo do Android, monocromático, splash e favicon); `app.json` com tema escuro, splash roxo `#1a1033` e ícone do iOS usando `icon.png` (saiu o `expo.icon` do modelo); imagens do modelo Expo apagadas (nenhuma tela usava); README reescrito para portfólio (funcionalidades, decisões de arquitetura, como rodar). `tsc` ✅, 112 testes ✅, `expo-doctor` 20/20 ✅, export web e iOS ✅. Obs.: o Expo Go mostra o ícone do Expo Go, não o do app; o ícone próprio aparece num build (EAS) e no README.
- **Etapa 11 — parte 2 (2026-12-20):** GIF de demonstração (`docs/media/demo.gif`, 260 px, 8 fps, ~4,8 MB) e 5 prints (feed, mapa, local, postar, perfil) no README, tirados do vídeo de tela que o usuário gravou no iPhone. Ficaram **de fora** de propósito (repositório público): a rota no Apple Maps (mostrava a localização real do usuário), o perfil pessoal do Instagram e as telas do Lua Roxa Club com o @ de teste. O vídeo original não foi para o Git.
- Limpezas de segurança junto: `is_secret_title` saiu da API (esquema `private`); tabela `venues` só leitura também nas permissões.

### Funcionalidades implementadas
- Tela de boas-vindas "Qual a Boa 🍻" (fundo roxo, título e subtítulo), rodando no iPhone via Expo Go.

### Testes realizados e resultados
- Etapa 0: `node --version` → v24.21.0 ✅; `git --version` → 2.56.0 ✅; `git push -u origin main` concluído e repositório conferido no navegador (4 arquivos e README renderizado) ✅.
- Etapa 1: app aberto no iPhone pelo Expo Go ✅; Fast Refresh testado com edição feita pelo usuário ✅; `npx tsc --noEmit` sem erros ✅; `npx expo-doctor@latest` 21/21 checks ✅; `/code-review` (nível low) sem apontamentos ✅. Testes automatizados (Jest) ficaram para a Etapa 2, de propósito.

- Etapa 2: `npm test` 4 suítes / 28 testes ✅; `npx tsc --noEmit` sem erros ✅ (foi preciso `"types": ["jest", "node"]` no tsconfig e regenerar `.expo/types` com `expo start`); versão web conferida no navegador: feed, local e perfil sem erros no console ✅. **Falta testar no iPhone.**
- Etapa 3: como `anon`, `select` devolve 8 locais ✅, `insert` barrado pela RLS ✅, `update` afeta 0 linhas ✅; advisor de segurança do Supabase sem apontamentos ✅.
- Etapa 4: `npx tsc --noEmit` ✅; `npm test` 5 suítes / 32 testes ✅ (novo `venues-service.test.ts` com Supabase simulado); web: feed carrega os 8 locais do banco, tela do local abre pelo uuid real, `/venue/v1` mostra "não encontrado" ✅. **Falta testar no iPhone.**
- Etapa 5: no banco (com rollback) — trigger cria perfil ✅, nome inválido barrado ✅, usuário não edita os próprios pontos ✅ nem o perfil alheio ✅, edita o próprio título ✅, `is_username_available` ✅; advisor de segurança limpo ✅; `/security-review` sem achados ✅. App: `tsc` ✅, `npm test` 7 suítes / 60 testes ✅; web: sem login cai em `/login`, `/perfil` redireciona ✅, validação do cadastro mostra os 3 erros sem chamar o servidor ✅. **Cadastro/login reais não testados pelo Claude** (não digita credenciais em serviço externo): testar no iPhone.
- Etapa 6: no banco (com rollback), 10 cenários ✅ — anônimo barrado, comentário aparado, duração 2 h, 3º post barrado, outro local liberado, vibe 5 barrada, local inexistente barrado, insert/update direto barrados, libera de novo após 2 h. `/security-review` sem achados ✅. App: `tsc` ✅, `npm test` 8 suítes / 67 testes ✅, export web compila ✅. **Fluxo de postar não testado pelo Claude** (exige login): testar no iPhone.
- Etapa 7: no banco (com rollback) — na porta ✅, a 78 m ✅, a 156 m barrado com `TOO_FAR:156` ✅, latitude inválida/nula barrada ✅, usuário não consegue virar tester ✅, tester posta de SP ✅, tabela posts sem colunas de coordenada ✅. App: `tsc` ✅, 9 suítes / 77 testes ✅, `expo-doctor` 20/20 ✅, export web compila ✅, `/security-review` sem achados ✅. **Testar no iPhone:** permitir localização e postar (a conta é tester, então passa de qualquer lugar).
- Etapa 8: no banco (com rollback) — 5 posts = 50 pts/nível 2 ✅, usuário não edita níveis nem configuração ✅, mudar a regra vale para os próximos posts ✅, `level_for_points` 0/49/50/1500 → 1/1/2/7 ✅. App: `tsc` ✅, 10 suítes / 82 testes ✅, `expo-doctor` 20/20 ✅, export web ✅, `/security-review` sem achados ✅.
- Etapa 9: no banco (com rollback), 12 cenários ✅ — breno com Rainha baladeira e streak 1; 4 semanas seguidas → Fiel ao rolê; 3 semanas sem postar → streak 0; post às 4h → Inimigo do fim; secretos invisíveis para anon e para quem não desbloqueou; escolher título desbloqueado ok; bloqueado → `TITLE_LOCKED`; update direto, se dar título e editar streak barrados; tirar o título ok. App: `tsc` ✅, 11 suítes / 87 testes ✅, `expo-doctor` 20/20 ✅, export web ✅. `/security-review` achou 1 ponto MÉDIO: o id de um título secreto desbloqueado ficava visível para todos em `user_titles` → corrigido na migração 0012 (cada um vê os próprios desbloqueios; dos outros, só os não secretos) e testado ✅; tabelas de gamificação ficaram só-leitura para o app (`revoke all` + `grant select`).
- Etapa 10: `tsc` ✅, 12 suítes / 93 testes ✅ (6 novos do mapa), `expo-doctor` 20/20 ✅, export web ✅ e export iOS ✅ (bundle com o mapa nativo compila). Sem mudança no banco e sem leitura de localização, então sem `/security-review` nesta etapa. Mapa no iPhone: falta o teste do usuário.
- Horário/Instagram: `tsc` ✅, 13 suítes / 107 testes ✅ (10 de horário: aberto, fechando, madrugada, virada sábado→domingo, abre hoje/amanhã/quinta), `expo-doctor` 20/20 ✅, export web e iOS ✅, API pública devolve os horários ✅; no banco: horários só leitura, ninguém edita locais (0 linhas), secreto continua escondido de anônimo e de outro usuário ✅.

### Conceitos já aprendidos
- **Etapa 0:** terminal e comandos (`cd`, aspas em caminhos com espaço); Git (repositório, `git init`, `git status`, `git add`, `git commit`, Conventional Commits); `.gitignore` e por que segredos não vão para o Git; GitHub (remote, `origin`, `git remote add/set-url/-v`, `git push -u`, diferença entre push e pull); ler mensagens de erro; diferença entre warning e error (avisos LF/CRLF são inofensivos).
- **Etapa 2a/2b (parcial):** grupos de rotas `(tabs)`, rotas dinâmicas `[id]`, layouts aninhados (Stack + Tabs), `useLocalSearchParams`, Fragment `<>`, constantes compartilhadas (`theme.ts`), rotas tipadas; npm (`install`, `--save-dev`, dependencies × devDependencies), escopos `@familia/pacote`, versionamento semântico (`^`, `~`, versão exata), erro 404; `git mv`.
- **Etapa 1:** npx; create-expo-app e templates; SDK e compatibilidade com o Expo Go; dependências (`package.json`, `package-lock.json`, `node_modules`); por que não rodar `npm audit fix --force`; scripts do npm (`npm run`); Metro e Fast Refresh; reload (`r`) e `--clear`; estrutura de um componente (import, função, return com JSX, StyleSheet); `View`, `Text`, `StatusBar`; cores hexadecimais; expo-router (arquivo = tela) e `Stack`; diferença entre menu do editor e comando do terminal; `tsc --noEmit` e `expo-doctor`.

### Problemas conhecidos / observações
- 📌 **Easter eggs:** ao cadastrar os títulos secretos reais, usar **ids sem significado** (ex.: `secreto-1`, `s-7f3a`), nunca o nome (ex.: ~~`rei-do-karaoke`~~). Motivo: quem escolhe EXIBIR um título secreto torna o id visível no perfil público, e a função `is_secret_title` confirma se um id é secreto. Nome e descrição continuam escondidos de quem não desbloqueou.
- 📌 **ANTES DE PUBLICAR:** a conta `breno` está com `is_tester = true` (posta de qualquer lugar). Desligar com `update public.profiles set is_tester = false where username = 'breno';` e conferir que nenhuma outra conta tem `is_tester = true`. Para testar o raio de verdade antes disso, desligar temporariamente e ir até um local (ou criar um local de teste perto de casa).
- Advisor do Supabase: (1) `create_post` é SECURITY DEFINER executável por usuário logado — **intencional** (é a única porta de entrada dos posts); (2) "Leaked password protection" desligada — opção do painel (Authentication > Policies/Passwords), pode exigir plano pago; avaliar antes de publicar.
- Posts expirados continuam legíveis pela API (o app filtra `expires_at > agora`). Mantidos de propósito para a gamificação (Etapas 8–9); reavaliar privacidade/limpeza antes de publicar.
- ✅ (resolvido na Etapa 9) `selected_title_id` agora tem FK para `titles` e só muda pela função `select_title`, que confere o desbloqueio.
- ✅ (decidido em 2026-12-20) **Confirmação de e-mail desligada**, em vez da página própria: o link que não carregava deixa de existir. O usuário desligou em Supabase > Authentication > Sign In / Providers > Email > "Confirm email" (2026-12-20). O app já entra direto quando o cadastro devolve sessão (coberto por teste). Custo aceito: dá para cadastrar com e-mail de outra pessoa. Se um dia publicar de verdade, reavaliar (página própria + SMTP próprio).
- Os agentes do ECC (planejamento, revisão, testes, segurança) **não foram encontrados** nesta sessão. Substitutos disponíveis: agente `Plan` (planejamento), `/code-review` (revisão), `/security-review` (segurança); testes serão escritos diretamente.
- Limitação conhecida (MVP): a localização vem do celular e pode ser falsificada por apps de GPS falso. Aceitável para portfólio; registrar no README.
- Erros resolvidos na Etapa 0 (para referência): remote cadastrado com o link de exemplo (`SEU-USUARIO`), corrigido com `git remote set-url`; `Repository not found` porque o repositório ainda não tinha sido criado no site.
- Erros resolvidos na Etapa 1: celular não atualizava após salvar → reload (`r`); erros `[runtime not ready]` (ExpoAsset/ExponentConstants/"main" not registered) após um reload → temporários, resolvidos com `npx expo start --clear`.
- ✅ 2026-12-20: o Expo Go do iPhone passou para o SDK 58 e o projeto parou de abrir. Atualizado para o SDK 58 (expo 58.1.4, React 19.3, React Native 0.88). O `npx expo install --fix` travou num conflito de versões (ERESOLVE); resolvido apagando `node_modules` e `package-lock.json`, alinhando as versões e subindo as ferramentas de teste (jest ~30.5.2, @types/jest ^30, test-renderer ~1.3, jest-expo ~58.0.17). `expo-doctor` 20/20, `tsc` ok, 60 testes ok, export web ok. **No outro PC: rodar `npm install` dentro de `mobile/` depois do `git pull`.**
- Imagens de exemplo do template (react-logo, tabIcons, tutorial-web etc.) continuam em `mobile/assets/`; serão substituídas pela identidade visual na Etapa 11.
- Lição: não rodar `npm audit fix --force` em projeto Expo (troca versões compatíveis à força).
- Etapa 2a: `npx tsc --noEmit` pegou um link com rota tipada no formato errado (`href="/venue/v1"`); corrigido para `href={{ pathname: "/venue/[id]", params: { id: "v1" } }}`. Lição: funcionar no celular ≠ estar correto.
- Etapa 2a: `npx expo start` rodado na raiz deu `ConfigError ... package.json does not exist` (e ofereceu baixar o Expo 58). Comandos `npx expo`/`npm` rodam dentro de `mobile/`; comandos `git`, na raiz.
- Ponto de atenção do aprendizado: o usuário tem dificuldade com os comandos `git add`, `commit` e `push` (o `status` está tranquilo). Foi criado o `docs/guia-git.md`; praticar no início das próximas sessões.
- Etapa 2b (instalação de testes): `npx expo install ... "--" --dev` colocou `jest`/`jest-expo`/`@types/jest` em `dependencies` (o `npx expo install` grava pacotes do SDK sempre em `dependencies` e o `--dev` está obsoleto no npm). Corrigido movendo os 3 para `devDependencies` no `package.json` + `npm install`. Lição: para jogar em devDependencies, editar o package.json ou usar `npm install --save-dev` direto (para pacotes fora do SDK).
- Versões de teste (SDK 58): jest ~30.5.2, jest-expo ~58.0.17, @types/jest ^30, @testing-library/react-native ^14.1.0, test-renderer ~1.3.0.
- `npm audit --omit=dev` mostra 61 vulnerabilidades (antes da correção: 65). Não caiu mais porque o `expo-router` declara a `@testing-library/react-native` como dependência opcional (peer), então o npm conta as ferramentas de teste como parte do app. São ferramentas de desenvolvimento; não rodar `npm audit fix --force`. Reavaliar na atualização para o SDK 58.
