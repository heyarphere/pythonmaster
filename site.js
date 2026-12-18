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

