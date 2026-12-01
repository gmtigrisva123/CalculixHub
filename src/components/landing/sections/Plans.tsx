/**
 * "Pricing": three plans, one switch between monthly and yearly, and nothing
 * the page cannot stand behind.
 *
 * Every name, price and feature comes from shared/plans.ts, the same file the
 * workspace Plan screen and the checkout route read, so the front page cannot
 * quote a price the checkout does not charge. A feature still being built is
 * drawn with an open dashed ring and the words "in the works". While checkout
 * is not switched on, the Pro slip says so and offers the preview instead of a
 * purchase.
 */

import { useEffect, useState } from 'react';
import { PLANS, PLAN_ORDER, TEAM_MIN_SEATS, dollars, monthlyEquivalent, yearlySaving, type BillingCycle, type Plan } from '../../../../shared/plans';
import { billingConfig } from '../../../services/data/plan';
import { Arrow } from '../kit';

export default function Plans({ onRegister }: { onRegister: () => void }) {
  const [cycle, setCycle] = useState<BillingCycle>('yearly');
  // null until the server has answered; the slip then says which of the two it is.
  const [checkout, setCheckout] = useState<boolean | null>(null);
  useEffect(() => { let alive = true; void billingConfig().then(config => { if (alive) setCheckout(config.checkout); }); return () => { alive = false; }; }, []);
  const saving = yearlySaving(PLANS.pro);

  return (
    <section className="lp-plans" id="plans" aria-labelledby="lp-plans-title">
      <div className="lp-wrap">
        <header className="lp-head lp-plans-head">
          <h2 id="lp-plans-title" className="lp-h2">Free to practise. Pro for the season.</h2>
          <div className="lp-cycle" role="radiogroup" aria-label="Billing period">
            {(['monthly', 'yearly'] as const).map(value => (
              <button key={value} type="button" role="radio" aria-checked={cycle === value} onClick={() => setCycle(value)}>
                {value === 'monthly' ? 'Monthly' : `Yearly, save ${saving}%`}
              </button>
            ))}
          </div>
        </header>

        <div className="lp-plan-row">
          {PLAN_ORDER.map(id => {
            const plan = PLANS[id];
            return (
              <article key={id} className="lp-plan" data-plan={id}>
                <h3 className="lp-plan-name">{plan.name}</h3>
                <Price plan={plan} cycle={cycle} />
                <p className="lp-plan-for">{plan.audience}</p>
                {id !== 'free' && <p className="lp-plan-plus">Everything in {id === 'pro' ? 'Free' : 'Pro'}, and</p>}
                <ul className="lp-plan-list">
                  {plan.features.map(feature => (
                    <li key={feature.label} data-state={feature.state}>
                      {feature.state === 'ready' ? <Tick /> : <Soon />}
                      <span>{feature.label}{feature.state === 'planned' && <em> in the works</em>}</span>
                    </li>
                  ))}
                </ul>
                <div className="lp-plan-action">
                  {id === 'free' && (
                    <button type="button" className="lp-btn lp-btn-ink" onClick={onRegister}>
                      <span>Create a free account</span>
                      <Arrow />
                    </button>
                  )}
                  {id === 'pro' && (
                    <>
                      <a className="lp-btn lp-btn-ink" href="/?auth=signup&tab=plan">
                        <span>{checkout ? 'Start with Pro' : 'Try Pro in the preview'}</span>
                        <Arrow />
                      </a>
                      {checkout === false && <p className="lp-plan-fine">Checkout isn’t open yet. Until it is, every account gets Pro’s features at no charge, and you’ll hear before that changes.</p>}
                      {checkout && <p className="lp-plan-fine">Cancel any time. You keep Pro until the period you paid for ends.</p>}
                    </>
                  )}
                  {id === 'team' && (
                    <>
                      <a className="lp-link lp-link-ink" href="/?auth=signup&tab=plan">Tell us about your group <Arrow size={14} /></a>
                      <p className="lp-plan-fine">From {TEAM_MIN_SEATS} students, arranged with you directly.</p>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <ul className="lp-promises">
          <li><b>Free is not a trial.</b> Placement, practice, the archive and the Arena don’t expire.</li>
          <li><b>No adverts, no data for sale.</b> Pro and Team are what pay for the servers.</li>
          <li><b>Leave with your work.</b> Download everything, or delete your account, from Settings.</li>
        </ul>
      </div>
    </section>
  );
}

function Price({ plan, cycle }: { plan: Plan; cycle: BillingCycle }) {
  if (plan.price.monthly === 0) return <p className="lp-plan-price"><strong>$0</strong><span>for as long as you like</span></p>;
  const cents = cycle === 'yearly' ? monthlyEquivalent(plan) : plan.price.monthly;
  return (
    <p className="lp-plan-price">
      <strong className="lp-tabular">{dollars(cents)}</strong>
      <span>{plan.unit ? `${plan.unit}, ` : ''}a month{cycle === 'yearly' ? `, billed ${dollars(plan.price.yearly)} a year` : ''}</span>
    </p>
  );
}

function Tick() {
  return (
    <svg className="lp-plan-mark" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.5 8.4 6.6 11.4 12.5 4.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A planned feature: an open, dashed ring where a tick will go. */
function Soon() {
  return (
    <svg className="lp-plan-mark" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.6" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2.4 2.2" />
    </svg>
  );
}
