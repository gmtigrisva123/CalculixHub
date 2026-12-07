/**
 * The plans: three columns of one sheet, a switch between monthly and yearly,
 * and nothing the page cannot stand behind.
 *
 * Every name, price and feature comes from shared/plans.ts, the file the
 * workspace's Plan screen and the checkout read, so this page cannot quote a
 * price the checkout does not charge. A feature still being built is marked
 * "in the works". Until checkout is switched on, the Pro column says so.
 */

import { useEffect, useRef, useState } from 'react';
import { PLANS, PLAN_ORDER, TEAM_MIN_SEATS, dollars, monthlyEquivalent, yearlySaving, type BillingCycle, type Plan } from '../../../../shared/plans';
import { billingConfig } from '../../../services/data/plan';
import { Heading, Icon, useArrival } from '../ui';

const PROMISES: [string, string][] = [
  ['Free is not a trial.', 'Placement, practice, the archive and the Arena do not expire.'],
  ['No adverts, no data for sale.', 'Pro and Team are what pay for the servers.'],
  ['Leave with your work.', 'Download everything, or delete your account, from Settings.'],
];

export default function Plans({ onRegister }: { onRegister: () => void }) {
  const [cycle, setCycle] = useState<BillingCycle>('yearly');
  // null until the server has answered; the Pro column then says which of the two it is.
  const [checkout, setCheckout] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    void billingConfig().then(config => { if (live) setCheckout(config.checkout); });
    return () => { live = false; };
  }, []);
  const saving = yearlySaving(PLANS.pro);
  const slab = useRef<HTMLElement>(null);
  const arrived = useArrival(slab);

  return (
    <section className="lx-section lx-plans lx-slab" id="plans" aria-labelledby="lx-plans-title" ref={slab} data-seen={arrived}>
      <div className="lx-wrap">
        <div className="lx-plans-top">
          <header className="lx-head">
            <Heading id="lx-plans-title">Free, and it stays free.</Heading>
            <p className="lx-lede">Placement, practice, the whole archive and the Arena cost nothing. Pro adds the planning around them.</p>
          </header>
          <fieldset className="lx-cycle">
            <legend className="lx-sr">Billing period</legend>
            {(['monthly', 'yearly'] as const).map(value => (
              <label key={value} className="lx-cycle-option">
                <input type="radio" name="lx-cycle" value={value} checked={cycle === value} onChange={() => setCycle(value)} />
                <span>{value === 'monthly' ? 'Monthly' : `Yearly, save ${saving}%`}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="lx-plan-sheet">
          {PLAN_ORDER.map(id => {
            const plan = PLANS[id];
            return (
              <article key={id} className="lx-plan" data-plan={id}>
                <h3 className="lx-plan-name">{plan.name}</h3>
                <Price plan={plan} cycle={cycle} />
                <p className="lx-plan-for">{plan.audience}</p>
                <ul className="lx-plan-list" role="list" aria-label={id === 'free' ? 'Included' : `Everything in ${id === 'pro' ? 'Free' : 'Pro'}, and`}>
                  {id !== 'free' && <li className="lx-plan-plus" aria-hidden="true">Everything in {id === 'pro' ? 'Free' : 'Pro'}, and</li>}
                  {plan.features.map(feature => (
                    <li key={feature.label} data-state={feature.state}>
                      {feature.state === 'ready' ? <Icon name="check" /> : <Soon />}
                      <span>{feature.label}{feature.state === 'planned' && <b className="lx-plan-soon"> in the works</b>}</span>
                    </li>
                  ))}
                </ul>
                <div className="lx-plan-way">
                  {id === 'free' && (
                    <button type="button" className="lx-btn lx-btn-ink" onClick={onRegister}>
                      <span>Create a free account</span>
                      <span className="lx-btn-tip"><Icon name="arrow" /></span>
                    </button>
                  )}
                  {id === 'pro' && (
                    <>
                      <a className="lx-btn lx-btn-line" href="/?auth=signup&tab=plan">
                        <span>{checkout ? 'Start with Pro' : 'Try Pro in the preview'}</span>
                        <span className="lx-btn-tip"><Icon name="arrow" /></span>
                      </a>
                      {checkout === false && <p className="lx-fine">Checkout is not open yet. Until it is, every account gets Pro’s features at no charge, and you will hear before that changes.</p>}
                      {checkout && <p className="lx-fine">Cancel any time. You keep Pro until the period you paid for ends.</p>}
                    </>
                  )}
                  {id === 'team' && (
                    <>
                      <a className="lx-btn lx-btn-line" href="/?auth=signup&tab=plan">
                        <span>Tell us about your group</span>
                        <span className="lx-btn-tip"><Icon name="arrow" /></span>
                      </a>
                      <p className="lx-fine">From {TEAM_MIN_SEATS} students, arranged with you directly.</p>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <ul className="lx-promises" role="list">
          {PROMISES.map(([head, rest]) => <li key={head}><strong>{head}</strong> {rest}</li>)}
        </ul>
      </div>
    </section>
  );
}

function Price({ plan, cycle }: { plan: Plan; cycle: BillingCycle }) {
  if (plan.price.monthly === 0) return <p className="lx-plan-price"><strong className="lx-num">$0</strong><span>for as long as you like</span></p>;
  const cents = cycle === 'yearly' ? monthlyEquivalent(plan) : plan.price.monthly;
  return (
    <p className="lx-plan-price">
      {/* Keyed by the period, so a change of period brings the new figure in from below. */}
      <strong key={cycle} className="lx-num lx-plan-figure">{dollars(cents)}</strong>
      <span>{plan.unit ? `${plan.unit}, ` : ''}a month{cycle === 'yearly' ? `, billed ${dollars(plan.price.yearly)} a year` : ''}</span>
    </p>
  );
}

/** A feature still being built: an open, dashed ring where a tick will go. */
function Soon() {
  return (
    <svg className="lx-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.25" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.4 2.2" />
    </svg>
  );
}
