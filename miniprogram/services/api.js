const quizEngine = require('../logic/quizEngine');

function startQuiz(type, size) {
  return Promise.resolve(quizEngine.startQuiz(type, size));
}

function submitQuiz(req) {
  return Promise.resolve(quizEngine.submitQuiz(req));
}

module.exports = {
  startQuiz,
  submitQuiz,
  exportResultText: quizEngine.exportResultText,
  resultToText: quizEngine.resultToText,
};
