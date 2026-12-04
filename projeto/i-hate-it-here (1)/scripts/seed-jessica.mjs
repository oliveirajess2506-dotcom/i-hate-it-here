#!/usr/bin/env node
/**
 * Script opcional via CLI para criar o perfil "Jéssica" no Supabase
 * e popular automaticamente as 29 séries iniciais puxando episódios,
 * detecção festiva (PT-BR + EN-US) e streamings no Brasil direto do TMDB.
 *
 * Uso:
 *   VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... VITE_TMDB_API_KEY=... \
 *   JESSICA_PIN=1234 node scripts/seed-jessica.mjs
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const TMDB_API_KEY = process.env.VITE_TMDB_API_KEY;
const JESSICA_PIN = process.env.JESSICA_PIN || '1234';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !TMDB_API_KEY) {
  console.error(
    'Erro: defina VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY e VITE_TMDB_API_KEY nas variáveis de ambiente.'
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const SERIES_LIST = [
  { name: 'Arqueiro (Arrow)', query: 'Arrow', year: 2012, moods: ['Ação & Heróis', 'Drama & Mistério'] },
  { name: 'Boy Meets World (O Mundo é dos Jovens)', query: 'Boy Meets World', year: 1993, moods: ['Nostalgia', 'Conforto & Leveza', 'Dar Risada'] },
  { name: 'Brooklyn Nine-Nine', query: 'Brooklyn Nine-Nine', year: 2013, moods: ['Dar Risada', 'Conforto & Leveza'] },
  { name: 'Criminal Minds', query: 'Criminal Minds', year: 2005, moods: ['Drama & Mistério'] },
  { name: 'Friends', query: 'Friends', year: 1994, moods: ['Conforto & Leveza', 'Dar Risada', 'Nostalgia'] },
  { name: 'Garota Conhece o Mundo (Girl Meets World)', query: 'Girl Meets World', year: 2014, moods: ['Conforto & Leveza', 'Nostalgia'] },
  { name: 'Gossip Girl', query: 'Gossip Girl', year: 2007, moods: ['Drama & Mistério', 'Nostalgia'] },
  { name: "Grey's Anatomy", query: "Grey's Anatomy", year: 2005, moods: ['Drama & Mistério', 'Conforto & Leveza'] },
  { name: 'How I Met Your Mother', query: 'How I Met Your Mother', year: 2005, moods: ['Dar Risada', 'Conforto & Leveza', 'Nostalgia'] },
  { name: 'Jessie', query: 'Jessie', year: 2011, moods: ['Dar Risada', 'Nostalgia', 'Conforto & Leveza'] },
  { name: "Lendas do Amanhã (DC's Legends of Tomorrow)", query: "DC's Legends of Tomorrow", year: 2016, moods: ['Ação & Heróis', 'Dar Risada'] },
  { name: 'Mente Excepcional (High Potential)', query: 'High Potential', year: 2024, moods: ['Drama & Mistério', 'Conforto & Leveza'] },
  { name: 'Modern Family', query: 'Modern Family', year: 2009, moods: ['Dar Risada', 'Conforto & Leveza'] },
  { name: 'O Mentalista (The Mentalist)', query: 'The Mentalist', year: 2008, moods: ['Drama & Mistério'] },
  { name: 'One Tree Hill', query: 'One Tree Hill', year: 2003, moods: ['Drama & Mistério', 'Nostalgia', 'Conforto & Leveza'] },
  { name: 'Os Originais (The Originals)', query: 'The Originals', year: 2013, moods: ['Drama & Mistério', 'Ação & Heróis'] },
  { name: 'Percy Jackson e os Olimpianos (Percy Jackson and the Olympians)', query: 'Percy Jackson and the Olympians', year: 2023, moods: ['Ação & Heróis', 'Conforto & Leveza'] },
  { name: 'Private Practice', query: 'Private Practice', year: 2007, moods: ['Drama & Mistério', 'Conforto & Leveza'] },
  { name: 'Revenge', query: 'Revenge', year: 2011, moods: ['Drama & Mistério'] },
  { name: 'Smallville', query: 'Smallville', year: 2001, moods: ['Ação & Heróis', 'Nostalgia'] },
  { name: 'Sou Luna (Soy Luna)', query: 'Soy Luna', year: 2016, moods: ['Conforto & Leveza', 'Nostalgia'] },
  { name: 'Station 19', query: 'Station 19', year: 2018, moods: ['Drama & Mistério', 'Ação & Heróis'] },
  { name: 'Supergirl', query: 'Supergirl', year: 2015, moods: ['Ação & Heróis', 'Conforto & Leveza'] },
  { name: 'Supernatural', query: 'Supernatural', year: 2005, moods: ['Drama & Mistério', 'Ação & Heróis', 'Nostalgia'] },
  { name: 'The Flash', query: 'The Flash', year: 2014, moods: ['Ação & Heróis'] },
  { name: 'The O.C.', query: 'The O.C.', year: 2003, moods: ['Drama & Mistério', 'Nostalgia'] },
  { name: 'The Vampire Diaries', query: 'The Vampire Diaries', year: 2009, moods: ['Drama & Mistério', 'Nostalgia'] },
  { name: 'Três é Demais (Full House - 1987)', query: 'Full House', year: 1987, moods: ['Conforto & Leveza', 'Dar Risada', 'Nostalgia'] },
  { name: 'Violetta', query: 'Violetta', year: 2012, moods: ['Conforto & Leveza', 'Nostalgia'] },
];

const FESTIVE_KEYWORDS = {
  Natal: ['natal', 'christmas', 'xmas', 'santa', 'papai noel', 'noel', 'holiday'],
  Halloween: ['halloween', 'dia das bruxas', 'bruxas', 'trick or treat', 'spooky'],
  'Ação de Graças': ['ação de graças', 'acao de gracas', 'thanksgiving', 'turkey'],
};

function normalize(text) {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectFestive(titlePt, synPt, titleEn, synEn) {
  const combined = normalize(`${titlePt} ${synPt} ${titleEn} ${synEn}`);
  if (!combined) return [];
  const tags = [];
  for (const [tag, words] of Object.entries(FESTIVE_KEYWORDS)) {
    const hit = words.some((w) => {
      const nw = normalize(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^a-z0-9])${nw}($|[^a-z0-9])`, 'i').test(combined);
    });
    if (hit) tags.push(tag);
  }
  return tags;
}

async function tmdbFetch(path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const isBearer = TMDB_API_KEY.length > 50 || TMDB_API_KEY.startsWith('eyJ');
  const headers = { Accept: 'application/json' };
  if (isBearer) headers.Authorization = `Bearer ${TMDB_API_KEY}`;
  else url.searchParams.set('api_key', TMDB_API_KEY);
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`TMDB HTTP ${res.status} em ${path}`);
  return res.json();
}

async function main() {
  const email = 'jessica@comfortzone.app';
  const password = JESSICA_PIN.length >= 6 ? JESSICA_PIN : `mcz_pin_${JESSICA_PIN}`;

  console.log('1) Autenticando ou criando perfil Jéssica no Supabase...');
  let { data: authData } = await supabase.auth.signInWithPassword({ email, password });
  if (!authData?.user) {
    const signUp = await supabase.auth.signUp({ email, password });
    if (signUp.error) throw signUp.error;
    authData = signUp.data;
  }
  const profileId = authData.user.id;

  await supabase.from('profiles').upsert({
    id: profileId,
    username: 'jessica',
    display_name: 'Jéssica',
    avatar_color: '#DCD0F5',
  });

  console.log(`2) Populando ${SERIES_LIST.length} séries do TMDB para Jéssica (${profileId})...`);
  for (let i = 0; i < SERIES_LIST.length; i++) {
    const item = SERIES_LIST[i];
    console.log(`[${i + 1}/${SERIES_LIST.length}] ${item.name}`);

    const search = await tmdbFetch('/search/tv', {
      query: item.query,
      first_air_date_year: String(item.year),
      language: 'pt-BR',
    });
    const best = search.results?.[0];
    if (!best) {
      console.warn(`  -> Não encontrada no TMDB: ${item.name}`);
      continue;
    }

    const [details, providers] = await Promise.all([
      tmdbFetch(`/tv/${best.id}`, { language: 'pt-BR' }),
      tmdbFetch(`/tv/${best.id}/watch/providers`),
    ]);

    const brPlatforms = Array.from(
      new Set((providers.results?.BR?.flatrate || []).map((p) => p.provider_name))
    );
    const rawSeasons = (details.seasons || []).filter((s) => s.season_number >= 1 && s.episode_count > 0);
    const runtimes = [...(details.episode_run_time || [])];
    const seasons = [];
    const episodes = [];

    for (const s of rawSeasons) {
      const [pt, en] = await Promise.all([
        tmdbFetch(`/tv/${best.id}/season/${s.season_number}`, { language: 'pt-BR' }).catch(() => ({ episodes: [] })),
        tmdbFetch(`/tv/${best.id}/season/${s.season_number}`, { language: 'en-US' }).catch(() => ({ episodes: [] })),
      ]);
      const ptEps = pt.episodes || [];
      const enEps = en.episodes || [];
      const enMap = new Map(enEps.map((e) => [e.episode_number, e]));
      const list = ptEps.length >= enEps.length ? ptEps : enEps;

      seasons.push({
        season_number: s.season_number,
        episode_count: list.length || s.episode_count,
        name: s.name || `Temporada ${s.season_number}`,
      });

      for (const ep of list) {
        const ptEp = ptEps.find((e) => e.episode_number === ep.episode_number);
        const enEp = enMap.get(ep.episode_number);
        if (ptEp?.runtime) runtimes.push(ptEp.runtime);
        episodes.push({
          season_number: s.season_number,
          episode_number: ep.episode_number,
          title: ptEp?.name || enEp?.name || `Episódio ${ep.episode_number}`,
          title_en: enEp?.name || '',
          synopsis: ptEp?.overview || enEp?.overview || '',
          synopsis_en: enEp?.overview || '',
          festive_tags: detectFestive(ptEp?.name, ptEp?.overview, enEp?.name, enEp?.overview),
          is_supreme_comfort: false,
          personal_note: '',
        });
      }
    }

    const validRt = runtimes.filter((r) => r >= 10 && r <= 120);
    const avgRt = validRt.length ? Math.round(validRt.reduce((a, b) => a + b, 0) / validRt.length) : 45;

    const { data: inserted, error: insErr } = await supabase
      .from('series')
      .insert({
        profile_id: profileId,
        tmdb_id: details.id,
        name: item.name,
        original_name: details.original_name || item.query,
        genres: (details.genres || []).map((g) => g.name),
        moods: item.moods,
        duration_category: avgRt <= 32 ? '20' : '45',
        avg_runtime: avgRt,
        streaming_providers: brPlatforms,
        is_active: true,
        total_seasons: Math.max(1, seasons.length),
        tmdb_synced: true,
      })
      .select('id')
      .single();

    if (insErr) {
      console.error(`  -> Erro ao inserir ${item.name}:`, insErr.message);
      continue;
    }

    const seriesId = inserted.id;
    if (seasons.length) {
      await supabase.from('seasons').insert(seasons.map((s) => ({ ...s, series_id: seriesId })));
    }
    for (let j = 0; j < episodes.length; j += 200) {
      await supabase
        .from('episodes')
        .insert(episodes.slice(j, j + 200).map((e) => ({ ...e, series_id: seriesId })));
    }
  }

  console.log('Concluído com sucesso! Perfil Jéssica pronto no Supabase.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
