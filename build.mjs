// Injects shared partials between <!-- @name --> ... <!-- /@name --> markers. Idempotent: run after editing partials.
import { readFileSync, writeFileSync } from 'node:fs';
const pages = ['about.html', 'build.html', 'contact.html', 'growth.html', 'index.html', 'intelligence.html', 'privacy.html', 'strategy.html', 'thinking.html', 'work.html', 'work/ara-water.html', 'work/art-for-tomorrow.html', 'work/athens-democracy-forum.html', 'work/circuhealth-clinic.html', 'work/decibel-events.html', 'work/duggal-greenhouse.html', 'work/duggal-visual-solutions.html', 'work/fortnine.html', 'work/holberton-nyc.html', 'work/i-lead-generation.html', 'work/lana-time.html', 'work/lathea.html', 'work/lau-new-york.html', 'work/leag.html', 'work/lebanese-american-university-academy-of-continuing-education.html', 'work/lebanon-and-beyond.html', 'work/lucinda-loya-interiors.html', 'work/melbourne-institute-of-dance.html', 'work/one-stop-parking.html', 'work/pinto-collection.html', 'work/risepoint.html', 'work/shifting-gaia.html', 'work/small-business-administration.html', 'work/talentdu.html', 'work/wills-and-co-advisory-group.html', 'work/xm-arabia.html', 'thinking/agency-report-pipeline.html', 'thinking/five-ai-workflows.html', 'thinking/geo-explained.html'];
for (const page of pages) {
  const root = '../'.repeat(page.split('/').length - 1);
  let html = readFileSync(page, 'utf8');
  for (const name of ['header', 'footer']) {
    const part = readFileSync(`partials/${name}.html`, 'utf8').replaceAll('{{root}}', root).trim();
    html = html.replace(new RegExp(`<!-- @${name} -->[\\s\\S]*?<!-- /@${name} -->`), `<!-- @${name} -->\n${part}\n<!-- /@${name} -->`);
  }
  writeFileSync(page, html);
  console.log('built', page);
}
