/**
 * "233 past papers, in one pile": the archive as the thing it would be on a
 * desk. The pile in the photograph has exactly one sheaf for each paper, and
 * the dated slips hanging out of it mark the decades from 1959 up.
 *
 * Every figure comes from archiveFigures.ts, which a test recomputes from the
 * catalog, so the page cannot quote a number the archive does not hold.
 */

import { ARCHIVE_FIGURES } from '../archiveFigures';
import { Plate } from '../desk/Film';
import { Arrow } from '../kit';

const grouped = (value: number) => value.toLocaleString('en-US');

export default function Archive() {
  const { problems, papers, proofs, firstYear, lastYear, families } = ARCHIVE_FIGURES;
  return (
    <section className="lp-archive" id="archive" aria-labelledby="lp-archive-title">
      <div className="lp-wrap lp-archive-grid">
        <figure className="lp-archive-pile">
          <Plate shot="archive" alt={`A pile of ${papers} past papers on the desk, with dated slips hanging out of it from 1959 at the bottom to 2020 near the top.`} sizes="(min-width: 60rem) 36vw, 88vw" />
          <figcaption>One sheaf for each paper. The slips mark the decades.</figcaption>
        </figure>
        <div className="lp-archive-copy">
          <h2 id="lp-archive-title" className="lp-h2">{papers} past papers, in one pile.</h2>
          <p className="lp-lede">
            Every paper from the first IMO in {firstYear} to {lastYear}. Sit a whole one against the clock, or take a single problem out of the middle.
          </p>
          <dl className="lp-figures">
            <div><dt>problems</dt><dd className="lp-tabular">{grouped(problems)}</dd></div>
            <div><dt>past papers</dt><dd className="lp-tabular">{grouped(papers)}</dd></div>
            <div><dt>to be proved</dt><dd className="lp-tabular">{grouped(proofs)}</dd></div>
          </dl>
          <table className="lp-ledger">
            <caption className="sr-only">The four banks of the archive</caption>
            <thead>
              <tr><th scope="col">Bank</th><th scope="col">How you answer</th><th scope="col" className="lp-num">Papers</th><th scope="col" className="lp-num">Problems</th></tr>
            </thead>
            <tbody>
              {families.map(family => (
                <tr key={family.family}>
                  <th scope="row">{family.family}</th>
                  <td>{family.format}</td>
                  <td className="lp-num lp-tabular">{family.papers}</td>
                  <td className="lp-num lp-tabular">{family.problems}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <a className="lp-btn lp-btn-paper" href="/?auth=signup&tab=archive">
            <span>Open the archive</span>
            <Arrow />
          </a>
        </div>
      </div>
    </section>
  );
}
