(() => {
  "use strict";

        const Q = [
            ['AI awareness', 1, 'Are you aware of where AI is being used within your practice, including by administrative staff and within existing software?', 'Map current and proposed AI uses, including built-in features and personal accounts.'],
            ['Informed consent', 0, 'Do you have a process for obtaining meaningful, specific and appropriately documented client consent for relevant uses of AI?', 'Develop a clear consent process that explains the purpose, relevant risks and alternatives.', true],
            ['Client rights and autonomy', 0, 'Can clients decline or withdraw consent for AI use without compromising their access to or quality of care?', 'Establish a workable non-AI alternative and explain how withdrawal is handled, including limits on previously processed data.', true],
            ['Software settings', 1, 'Have you reviewed default AI settings within existing software and established a process for assessing newly introduced AI features?', 'Audit existing settings and assign responsibility for reviewing software changes.'],
            ['Appropriate use', 0, 'Have you identified which tasks AI is suitable for, which require additional safeguards and which should remain human-led?', 'Create a risk-based list of permitted, restricted and unsuitable uses.'],
            ['Clinical oversight', 0, 'Do you have a process for reviewing AI-generated material, with the level of review proportionate to its intended use and risks?', 'Define review standards, from basic checks for low-risk material to comprehensive verification for consequential outputs.', true],
            ['AI literacy', 1, 'Do clinicians and administrative staff understand the limitations of AI tools, including inaccuracies, bias, omissions and overconfidence?', 'Provide role-specific training and practical examples of AI failures.'],
            ['Tool selection', 1, 'Do you have a process for evaluating AI tools before adoption, including evidence where relevant, privacy safeguards, suitability and limitations?', 'Use a consistent vendor assessment and document why each tool is approved or rejected.'],
            ['Client use of AI', 2, 'Are clinicians equipped to have informed, constructive conversations with clients about their own use of AI for mental health advice and support?', 'Develop conversation prompts about benefits, limitations, privacy and when to seek human support.'],
            ['Operational efficiency', 2, 'Have you systematically identified administrative, educational and other practice activities where AI could provide meaningful benefits with manageable risks?', 'Identify low-risk repetitive tasks and assess whether AI actually improves them.'],
            ['Ongoing evaluation', 2, 'Do you periodically evaluate whether AI is improving efficiency, quality of work or client care, while monitoring unintended consequences?', 'Set review dates and assess quality, time savings, client experience and unintended effects.']];

  const labels = [
    'Not yet considered',
    'Aware, but not addressed',
    'Partially addressed',
    'Established approach',
    'Established and regularly reviewed',
    'Not applicable — deliberately excluded or not relevant',
  ];
  const groups = ['Safety & ethics', 'Knowledge & capability', 'Effectiveness'];
  const answers = Array(Q.length).fill(null);
  const app = document.getElementById('readiness-app');
  const assessment = app.closest('.readiness-assessment');
  let i = 0;

  function show(html, moveFocus = true) {
    app.innerHTML = html;
    if (moveFocus) {
      const heading = document.getElementById('readiness-heading');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function start(moveFocus = true) {
    assessment.dataset.view = 'intro';
    show(`
      <hr class="readiness-divider" />
      <h2 id="readiness-heading" class="mb-1">How AI-ready is your practice?</h2>
            <p class="text-gold text-sm mb-1">Free self-assessment · ${Q.length} questions</p>

      <p class="card-text mb-1">Suitable for solo practitioners, clinics and mental health organisations, including those not currently using AI.</p>
      <p class="card-text mb-1">Approximately 5 minutes · Personalised results · No sign-up required</p>
      <button type="button" class="btn mt-0" data-action="question">Start assessment →</button>
    `, moveFocus);
  }

  function progress(value, max, label) {
    return `<progress class="readiness-progress" value="${value}" max="${max}" aria-label="${label}">${Math.round(value / max * 100)}%</progress>`;
  }

  function question() {
    assessment.dataset.view = 'question';
    const q = Q[i];
    show(`
      <p class="text-gold text-sm mb-1">Question ${i + 1} of ${Q.length} · ${groups[q[1]]}</p>
      ${progress(i + 1, Q.length, 'Question progress')}
      <h2 id="readiness-heading" class="mt-2 mb-1">${q[0]}</h2>
      <p id="readiness-prompt" class="mb-1">${q[2]}</p>
      <fieldset class="readiness-options" aria-describedby="readiness-prompt">
        <legend class="card-text mb-1">Choose the best description of your practice.</legend>
        ${labels.map((label, n) => n === 5 && ![1, 2, 10].includes(i) ? '' : `
          <label class="readiness-option">
            <input type="radio" name="readiness-answer" value="${n}" ${answers[i] === n ? 'checked' : ''}>
            <span>${label}</span>
          </label>
        `).join('')}
      </fieldset>
      <div class="form-navigation">
        <button type="button" class="btn btn-secondary mt-0" data-action="back">← Back</button>
        <button type="button" id="readiness-next" class="btn mt-0" data-action="next" ${answers[i] === null ? 'disabled' : ''}>${i === Q.length - 1 ? 'See my results' : 'Next →'}</button>
      </div>
    `);
  }

  function calc(indices) {
    const scored = indices.map(j => answers[j]).filter(x => x !== 5 && x !== null);
    return scored.length ? Math.round(scored.reduce((sum, x) => sum + x, 0) / (scored.length * 4) * 100) : null;
  }

  function results() {
    assessment.dataset.view = 'results';
    const pct = calc(Q.map((_, j) => j));
    const flags = Q.map((q, j) => ({ q, j })).filter(({ q, j }) => q[4] && answers[j] < 3);
    const priorities = Q.map((q, j) => ({ q, j }))
      .filter(({ j }) => answers[j] < 3)
      .sort((a, b) => Number(!!b.q[4]) - Number(!!a.q[4]) || answers[a.j] - answers[b.j]);
    const band = pct <= 25 ? 'Foundational' : pct <= 50 ? 'Developing' : pct <= 75 ? 'Established' : 'Advanced';
    show(`
      <p class="text-gold text-sm mb-1">Your practice readiness profile</p>
      <h2 id="readiness-heading" class="mb-1">${band} readiness</h2>
      <p class="readiness-score text-gold">${pct}%</p>
      <p class="card-text mb-2">Indicative self-reported score · ${answers.filter(x => x !== 5).length} of ${Q.length} questions scored</p>
      ${flags.length ? `
        <div class="readiness-flag mb-2">
          <h3 class="card-title mb-05">Priority areas for review</h3>
          <p>Consider reviewing your approach to ${flags.map(x => x.q[0].toLowerCase()).join(', ')}. Consider further education or advice where appropriate.</p>
        </div>
      ` : ''}
      <h3 class="text-2xl mb-1">Your three readiness areas</h3>
      ${groups.map((group, k) => {
        const p = calc(Q.map((q, j) => q[1] === k ? j : -1).filter(j => j >= 0));
        return `
          <div class="readiness-metric mb-1">
            <div class="flex justify-between gap-05 mb-05"><strong>${group}</strong><span>${p === null ? 'N/A' : p + '%'}</span></div>
            ${p === null ? '' : progress(p, 100, group)}
          </div>
        `;
      }).join('')}
      <h3 class="text-2xl mt-2 mb-1">Recommended next steps</h3>
      ${priorities.length ? priorities.map(({ q }) => `
        <div class="mb-1"><h4 class="card-title mb-05">${q[0]}</h4><p class="card-text">${q[3]}</p></div>
      `).join('') : '<p class="card-text">Maintain regular reviews and test whether your processes remain effective as tools and practice needs change.</p>'}
      <h3 class="text-2xl mt-2 mb-1">Question-by-question review</h3>
      ${Q.map((q, j) => `
        <p class="mb-1"><strong>${j + 1}. ${q[0]}</strong><br><span class="card-text">${labels[answers[j]]}</span></p>
      `).join('')}
      <p class="card-text text-sm mt-2">Scoring bands are illustrative, not validated. A high score does not establish compliance or guarantee safe AI use. Excluded items are not scored.</p>
      <div class="readiness-actions flex wrap gap-1 mt-2">
        <button type="button" class="btn mt-0" data-action="print">Print / save as PDF</button>
        <button type="button" class="btn btn-secondary mt-0" data-action="review">Review answers</button>
        <button type="button" class="btn btn-secondary mt-0" data-action="restart">Start again</button>
        <a class="btn btn-secondary mt-0" href="https://aiforclin.circle.so/c/resources">Explore AI for Clinicians resources</a>
      </div>
    `);
  }

  app.addEventListener('change', event => {
    if (event.target.name !== 'readiness-answer') return;
    answers[i] = Number(event.target.value);
    document.getElementById('readiness-next').disabled = false;
  });

  app.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    switch (button.dataset.action) {
      case 'question': question(); break;
      case 'back': if (i === 0) start(); else { i--; question(); } break;
      case 'next':
        if (answers[i] === null) return;
        if (i === Q.length - 1) results(); else { i++; question(); }
        break;
      case 'print': window.print(); break;
      case 'review': i = 0; question(); break;
      case 'restart': answers.fill(null); i = 0; start(); break;
    }
  });

  start(false);
})();
