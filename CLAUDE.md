# Instruções para o Claude Code — projeto Qual a Boa

## Contexto
- Projeto de portfólio. O usuário é iniciante em programação, mas desde 2026-12-20 prefere velocidade a aula (ver "Modo de trabalho").
- Toda a comunicação é em português do Brasil.
- Stack: React Native + Expo (TypeScript) na pasta `mobile/`; Supabase (PostgreSQL + Auth + RLS) na pasta `supabase/`.
- Ambiente: Windows 11 (PowerShell) e um iPhone com Expo Go para testes.

## Ao iniciar uma sessão
1. O usuário trabalha em **dois computadores** (casa e trabalho), e o histórico de conversas do Claude Code não passa de um para o outro. O contexto vive nos arquivos do repositório. Antes de qualquer coisa, rode `git pull` na raiz do projeto e confira com `git status` se não há trabalho pendente.
2. Leia o `PROGRESSO.md`.
3. Se a etapa atual tiver um plano salvo em `docs/` (por exemplo, `docs/plano-etapa-2.md`), leia-o antes de planejar de novo.
4. Retome da etapa indicada, sem repetir etapas concluídas e sem presumir testes que não estejam registrados.

## Ao encerrar uma sessão
- Atualize o `PROGRESSO.md` com o ponto exato onde paramos e o próximo passo.
- Garanta que tudo esteja em commit e com `git push`, para o outro computador receber o trabalho.
- Planos gerados por agentes (`Plan`) que ainda serão usados devem ser salvos em `docs/`. Os resultados dos agentes ficam numa pasta local do Claude Code e não vão para o outro computador.

## Modo de trabalho (desde 2026-12-20: modo rápido)
- O usuário pediu para **agilizar**: o Claude faz tudo — roda comandos, testes, `git commit` e `git push` sozinho e emenda as etapas sem pedir autorização entre elas.
- Nada de aula (as partes A–E foram aposentadas). Ao fim de cada etapa: um resumo curto do que mudou e do que testar no iPhone.
- Comandos `git` rodam na raiz do projeto; `npx`/`npm`, dentro de `mobile/`.
- Verificação: `npx tsc --noEmit`, `npm test` e a versão web (`npx expo start --web`) no navegador do Claude. O teste no iPhone (Expo Go) é com o usuário.
- O projeto Supabase pode ser criado e alterado pelo Claude (plano gratuito), com migrações versionadas em `supabase/migrations/`.
- Títulos secretos (easter eggs): a lista vem do usuário. Até lá, deixar espaço reservado e perguntar quando chegar a Etapa 9.

## Regras
- Diferencie decisão de arquitetura, regra de negócio e escolha de implementação quando for relevante.
- Nunca afirme que algo foi executado ou testado sem ter feito isso de verdade.
- Ao final de cada etapa: atualizar o `PROGRESSO.md`, commit (Conventional Commits) e push.
- `/security-review` nas etapas de login, banco de dados e localização.
- Segredos (chaves do Supabase etc.) só em `.env`, que nunca vai para o Git.
- Dependências: o `npx expo install` grava pacotes do SDK sempre em `dependencies`. Ferramentas de desenvolvimento vão para `devDependencies`. Nunca rode `npm audit fix --force`.

## Regras de negócio aprovadas
- O post expira em 2 horas.
- O check-in só vale num raio de 100 m. A localização é lida só durante a postagem (a busca começa ao abrir a tela de postar, desde 2026-12-20) e as coordenadas nunca são salvas.
- Só dá para postar com o local aberto (decidido em 2026-12-20). Sem horário cadastrado, não bloqueia.
- Conta de pessoa e conta de estabelecimento são separadas (escolha no cadastro, que pede só e-mail e senha). O dono cadastra o próprio local (CNPJ obrigatório, 1 por conta), que só aparece no mapa com a mensalidade de R$ 20 em dia, e muda a foto e o horário dele. Sem foto, aparece o ícone da categoria.
- Stories: a pessoa posta foto da câmera junto do "tá rolando" (grátis, some em 2 h, mesmas regras do post). O estabelecimento posta story próprio (24 h, até 10 por dia, com o selo "Publicidade", mesmo com o local fechado). 3 denúncias tiram do ar.
- Máximo de 2 posts por local a cada 2 horas, por usuário.
- Streak semanal.
- O usuário escolhe o título exibido entre os desbloqueados, e existem títulos secretos (easter eggs).
- Os locais de exemplo são de Belo Horizonte.
- Categorias de local: bar, balada, boteco, pub/cervejaria e casa de shows (pub e show acrescentadas em 2026-12-20).
- Título "Rainha baladeira": check-in em **5 lugares diferentes de qualquer categoria** (decidido em 2026-12-20; antes era "5 baladas"). Os posts já feitos contam.
- Locais mostram horário de funcionamento e Instagram; aviso "Fecha em X min" quando falta até 1 hora (pedido em 2026-12-20). Nunca inventar @ de Instagram para locais fictícios.
- Cadastro sem confirmação de e-mail: a conta entra direto (decidido em 2026-12-20).
