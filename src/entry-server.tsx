import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';

/** Used only at build time, to write each page's content into its HTML file. */
export const render = (path: string) =>
  renderToString(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>
  );
