import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/estatisticas')({
  head: () => ({ meta: [
    { title: 'Estatísticas — Jogos de Hoje' },
    { name: 'description', content: 'Estatísticas e artilharia do Brasileirão no Jogos de Hoje.' },
    { property: 'og:title', content: 'Estatísticas — Jogos de Hoje' },
    { property: 'og:description', content: 'Estatísticas e artilharia do Brasileirão.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  beforeLoad: () => {
    throw redirect({
      to: '/brasileirao',
      search: { tab: 'estatisticas' },
    });
  },
});
