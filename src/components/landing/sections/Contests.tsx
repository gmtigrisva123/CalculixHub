/**
 * The four contests the archive holds, straight under the opening: a visitor
 * who knows one of these names knows at once what the page is about. The
 * counts are the archive's own (figures.ts, checked by figures.test.ts).
 */

import { ARCHIVE, grouped } from '../figures';

export default function Contests() {
  return (
    <section className="lx-contests" aria-labelledby="lx-contests-title">
      <div className="lx-wrap">
        <h2 id="lx-contests-title" className="lx-contests-title">Real past papers from four contests</h2>
        <ul className="lx-contests-list" role="list">
          {ARCHIVE.shelves.map(entry => (
            <li key={entry.shelf} className="lx-contest">
              <p className="lx-contest-name">{entry.shelf}</p>
              <p className="lx-contest-count"><b className="lx-num">{grouped(entry.problems)}</b> problems in <b className="lx-num">{entry.papers}</b> papers</p>
              <p className="lx-contest-answer">{entry.answer}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
