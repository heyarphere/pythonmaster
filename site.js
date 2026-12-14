const next = document.querySelector('#trace-next');
if (next) {
  const trace = [
    ['01 / 03 · CLIENT', 'GET /lessons/1 HTTP/1.1', 'The browser asks the server for lesson 1.'],
    ['02 / 03 · SERVER', 'lesson = lessons.get(1)', 'The server finds the lesson with the requested ID.'],
    ['03 / 03 · RESPONSE', '200 OK\n{"title": "Variables and data types"}', 'The server returns the lesson as JSON. The browser can display its title.'],
  ];
  let step = 0;
  next.hidden = false;
  next.addEventListener('click', () => {
    step = (step + 1) % trace.length;
    const [stage, code, info] = trace[step];
    document.querySelector('#trace-stage').textContent = stage;
    document.querySelector('#trace-code').textContent = code;
    document.querySelector('#trace-info').textContent = info;
    document.querySelectorAll('.node').forEach((node, index) => node.classList.toggle('current', index === step));
    next.textContent = step === 2 ? 'Replay request ↺' : 'Next step →';
  });
}

const quiz = document.querySelector('#lesson-quiz');
if (quiz) {
  const result = document.querySelector('#quiz-result');
  document.querySelector('#check-answer').hidden = false;
  const feedback = {
    login: 'Correct. The expired session no longer identifies the learner, so the server requires a new sign-in before returning private books.',
    page: 'Try again. An open page can show a previous response, but the server checks the session on each new request.',
    empty: 'Try again. A session controls access. Its expiry does not remove the learner’s books.',
  };
  quiz.addEventListener('change', () => { result.textContent = ''; });
  quiz.addEventListener('submit', event => {
    event.preventDefault();
    const answer = new FormData(quiz).get('answer');
    if (Object.hasOwn(feedback, answer)) result.textContent = feedback[answer];
  });
}

const filterBar = document.querySelector('#phase-filter');
if (filterBar) {
  const buttons = filterBar.querySelectorAll('button[data-level]');
  const phases = document.querySelectorAll('.phase[data-level]');
  filterBar.hidden = false;
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const level = button.dataset.level;
      for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
      let visible = 0;
      for (const phase of phases) {
        phase.hidden = level !== 'all' && phase.dataset.level !== level;
        if (!phase.hidden) visible++;
      }
      document.querySelector('#phase-count').textContent = visible + ' phases';
    });
  }
}
