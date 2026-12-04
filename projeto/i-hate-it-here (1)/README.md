# I Hate It Here

Aplicativo web responsivo (**Mobile-First**, paleta **Lavanda Suave**) para organizar e sortear séries e episódios de conforto, com suporte a até **10 perfis independentes** no **Supabase** e integração completa com a **API do TMDB** (incluindo provedores de streaming no Brasil e detecção automática de episódios festivos).

## Funcionalidades Principais

- **Paleta Lavanda Suave**: fundo `#F7F4FB`, cards `#FFFFFF` com bordas `#E6DDF5`, destaques `#8B68C7` (hover `#7350B0`), badges `#EDE6F8`/`#5A3D8C` e tipografia `#2D223C`/`#6E6180`. Zero uploads ou carregamento de imagens (perfis em círculos pastéis com a letra inicial).
- **Até 10 Perfis Independentes + Compartilhamento**:
  - Cada perfil tem seu próprio Usuário e Senha/PIN no Supabase Auth.
  - Perfil principal **Jéssica** já pré-populado com todas as 29 séries da lista inicial (em ordem alfabética).
  - **Copiar série de outro perfil**: visualize o catálogo de outros perfis e importe qualquer série em 1 clique, trazendo todos os ajustes de temporadas, episódios e tags festivas.
- **TMDB + Onde Assistir (Brasil)**:
  - Busca nome, gêneros, duração média (`~20 min` ou `~45 min`), temporadas e lista completa de episódios (PT-BR e EN-US).
  - Consulta `/tv/{series_id}/watch/providers` filtrado para `BR` (`flatrate`). Quando indisponível, exibe claramente `"Onde assistir não encontrado"`.
- **Detecção Automática de Episódios Festivos**:
  - Analisa título e sinopse (português e inglês) para **Natal**, **Halloween** e **Ação de Graças**, com opção de edição manual em cada episódio.
- **Catálogo Alfabético, Pausa no Sorteio e Edição Manual Completa**:
  - Busca instantânea, chavinha **"Ativa no sorteio"**, botão **"Editar Série"** (alterar total de temporadas, quantidade exata de episódios por temporada, duração, streamings, estrela ★ **Conforto Supremo** e **Anotação Pessoal**).
- **4 Modos de Sorteio + Filtro de Tempo + Histórico dos Últimos 5**:
  - Filtro rápido no topo (`Qualquer duração`, `Tenho ~20 min`, `Tenho ~45 min`).
  - Modos: **Aleatório Total**, **Por Humor do Dia**, **Gênero ou Tema Especial** e **Só Conforto Supremo**.
  - Histórico discreto no rodapé com os 5 últimos sorteios salvos.

## Como Configurar Supabase e TMDB

1. **Instale as dependências**:
   ```bash
   npm install
   ```

2. **Configure o Supabase**:
   - No painel do Supabase, acesse **Authentication -> Providers -> Email** e **desative** `"Confirm email"` (permite criar perfis instantaneamente apenas com Usuário + Senha/PIN).
   - Execute todo o conteúdo de `supabase/schema.sql` no **SQL Editor** do Supabase.

3. **Configure as variáveis de ambiente** (ou insira diretamente no menu **Configurações** dentro do app):
   ```bash
   cp .env.example .env
   ```
   Preencha `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `VITE_TMDB_API_KEY`.

4. **Execute o aplicativo**:
   ```bash
   npm run dev
   ```

5. **(Opcional) Popular a conta Jéssica via CLI com TMDB ao vivo**:
   ```bash
   VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... VITE_TMDB_API_KEY=... node scripts/seed-jessica.mjs
   ```
   Ou simplesmente clique em **"Sincronizar catálogo com TMDB"** nas Configurações dentro do próprio aplicativo!
