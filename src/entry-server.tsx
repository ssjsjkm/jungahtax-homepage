import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { CALCULATORS } from './data/calculators';
import { COLUMN_CATEGORIES } from './data/categories';
import { COLUMNS } from './data/columns';
import { buildHeadTags, getAllStaticRoutes, resolveRoute } from './lib/routes';

export function render(url: string): { html: string; head: string; status: number } {
  const route = resolveRoute(url);
  const html = renderToString(
    <React.StrictMode>
      <App pathname={route.pathname} />
    </React.StrictMode>,
  );
  const head = buildHeadTags(route);
  const status = route.type === 'not-found' ? 404 : 200;
  return { html, head, status };
}

export function getPrerenderData() {
  return {
    routes: getAllStaticRoutes(),
    columns: COLUMNS,
    categories: COLUMN_CATEGORIES,
    calculators: CALCULATORS,
  };
}
