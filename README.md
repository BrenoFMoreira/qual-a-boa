<p align="center">
  <img src="mobile/assets/images/icon.png" alt="Ícone do Qual a Boa" width="120" />
</p>

# Qual a Boa 🍻

> Descubra em tempo real quais bares e baladas de Belo Horizonte estão bombando agora.

**Status:** projeto de portfólio, funcional no iPhone via Expo Go.

## O que é

O **Qual a Boa** responde à pergunta "qual a boa de hoje?". Quem está num bar ou balada avisa no app que o lugar "tá rolando", e quem está em casa vê, em tempo real, onde está bom naquele momento.

## Telas

<p align="center">
  <img src="docs/media/demo.gif" alt="Demonstração do app: feed, postagem, mapa, local e perfil" width="260" />
</p>

| Agora | Mapa | Local | Postar | Perfil |
|---|---|---|---|---|
| <img src="docs/media/feed.png" width="160" alt="Feed com ranking dos locais" /> | <img src="docs/media/mapa.png" width="160" alt="Mapa com marcadores coloridos" /> | <img src="docs/media/local.png" width="160" alt="Página do local com horário" /> | <img src="docs/media/postar.png" width="160" alt="Tela de postar" /> | <img src="docs/media/perfil.png" width="160" alt="Perfil com nível e títulos" /> |

## Funcionalidades

- **Feed "Agora"**: ranking dos locais pelo movimento das últimas 2 horas (quantidade de posts e média do clima: de boa, animado, bombando).
- **Mapa**: um marcador por local, colorido pelo movimento; tocar abre o local.
- **Página do local**: posts recentes, horário de funcionamento da semana, aviso de **"fecha em X min"**, link do Instagram e botão **"Como chegar"** (Waze, Apple Maps ou Google Maps).
- **Check-in com localização**: só dá para postar a até **100 m** do local. A localização é lida apenas durante a postagem, conferida no servidor e **nunca salva**.
- **Posts que expiram** em 2 horas e limite de 2 posts por local a cada 2 horas por pessoa.
- **Gamificação**: pontos por check-in, níveis com nome, streak semanal e títulos desbloqueáveis (inclusive secretos). Regras e números ficam em tabelas, então dá para ajustar sem publicar uma nova versão do app.
- **Conta**: cadastro com nome de usuário, login e sessão persistente.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| App mobile | React Native + Expo SDK 58 (TypeScript, Expo Router) |
| Mapa | react-native-maps (Apple Maps no iPhone) |
| Backend e banco | Supabase (PostgreSQL, Auth, Row Level Security) |
| Testes | Jest + React Native Testing Library |

## Decisões de arquitetura

- **O servidor é a fonte da verdade.** Toda regra que importa (raio de 100 m, limite de posts, pontos, níveis, streak, títulos) roda no banco, em funções e gatilhos. O app só exibe; nada que o cliente mande consegue burlar as regras.
- **Row Level Security em todas as tabelas.** Leitura pública só do que é público; escrita direta bloqueada. Posts entram apenas pela função `create_post`, e o título exibido muda apenas pela `select_title`, que confere se ele foi desbloqueado.
- **Privacidade da localização.** As coordenadas vão para o servidor só para medir a distância (fórmula de haversine) e são descartadas em seguida.
- **Títulos secretos de verdade.** Nome e descrição ficam invisíveis na API até a pessoa desbloquear, e ninguém vê quem desbloqueou um título secreto.
- **Regras configuráveis.** Pontos por check-in, níveis, títulos e horários ficam em tabelas (`game_settings`, `levels`, `titles`, `venue_hours`).
- **Migrações versionadas.** Todo o banco está em `supabase/migrations/`, em ordem.

## Estrutura do repositório

```
qual-a-boa/
├── mobile/                 # app React Native (Expo)
│   ├── src/app/            # telas (Expo Router): abas Agora, Mapa e Perfil, local, postar, login, cadastro
│   ├── src/components/     # componentes visuais
│   ├── src/lib/            # lógica pura e testada (ranking, horários, níveis, mapa, rotas)
│   ├── src/services/       # acesso ao Supabase e ao GPS
│   └── __tests__/          # testes automatizados
├── supabase/migrations/    # tabelas, regras de segurança, funções e dados de exemplo
├── PROGRESSO.md            # diário de desenvolvimento
└── README.md
```

## Como rodar

Pré-requisitos: [Node.js](https://nodejs.org/) 20 ou superior, o app **Expo Go** no celular (SDK 58) e um projeto Supabase com as migrações de `supabase/migrations/` aplicadas.

```bash
cd mobile
npm install
cp .env.example .env   # preencha a URL e a chave pública (publishable) do Supabase
npx expo start
```

Escaneie o QR code com a câmera do iPhone (ou pelo Expo Go no Android). O computador e o celular precisam estar na mesma rede Wi-Fi.

### Testes

```bash
cd mobile
npm test            # testes automatizados
npx tsc --noEmit    # checagem de tipos
```

## Observações

- Os locais, horários e dados de exemplo são **fictícios**.
- Veja o [PROGRESSO.md](PROGRESSO.md) para o histórico das etapas e as pendências.
