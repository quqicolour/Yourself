const { submitQuiz } = require('../../services/api');

const STORAGE_KEY = (id) => `quiz_state_${id}`;
const SESSION_KEY = (id) => `local_quiz_session_${id}`;
let nextTimer = null;

Page({
  data: {
    quizId: '',
    questions: [],
    currentIndex: 0,
    currentQuestion: null,
    currentAnswer: null,
    quizType: '',
    answers: {},
    total: 0,
    progress: 0,
    likertLabels: ['非常不符合', '不符合', '一般', '符合', '非常符合'],
  },

  onLoad(query) {
    const quizId = query.quizId;
    const cached = tt.getStorageSync(`quiz_${quizId}`);
    if (!cached) {
      tt.showToast({ title: '测试已过期', icon: 'error' });
      setTimeout(() => tt.navigateBack(), 1500);
      return;
    }
    const state = tt.getStorageSync(STORAGE_KEY(quizId));
    const session = tt.getStorageSync(SESSION_KEY(quizId));
    const index = state && state.index ? state.index : 0;
    const answers = state && state.answers ? state.answers : {};

    this.setData({
      quizId,
      questions: cached.questions,
      total: cached.questions.length,
      currentIndex: index,
      currentQuestion: cached.questions[index],
      currentAnswer: answers[cached.questions[index].id] !== undefined ? answers[cached.questions[index].id] : null,
      quizType: session && session.type ? session.type : '',
      answers,
      progress: Math.round(((index + 1) / cached.questions.length) * 100),
    });
  },

  onSelect(e) {
    this.clearNextTimer();
    const choice = Number(e.currentTarget.dataset.choice);
    const qid = this.data.currentQuestion.id;
    const answers = { ...this.data.answers, [qid]: choice };
    this.setData({ answers, currentAnswer: choice });
    this.persistState(this.data.currentIndex, answers);
    if (this.data.currentIndex < this.data.total - 1) {
      nextTimer = setTimeout(() => {
        nextTimer = null;
        this.onNext();
      }, 360);
    }
  },

  onBack() {
    this.clearNextTimer();
    this.persistState();
    if (this.data.currentIndex > 0) {
      this.updateIndex(this.data.currentIndex - 1);
      return;
    }
    if (this.data.quizType) {
      tt.redirectTo({
        url: `/pages/intro/intro?type=${this.data.quizType}`,
      });
      return;
    }
    tt.navigateBack();
  },

  onPrev() {
    this.clearNextTimer();
    if (this.data.currentIndex === 0) return;
    this.updateIndex(this.data.currentIndex - 1);
  },

  onNext() {
    this.clearNextTimer();
    const qid = this.data.currentQuestion.id;
    if (this.data.answers[qid] === undefined) {
      tt.showToast({ title: '请先选择答案', icon: 'error' });
      return;
    }
    if (this.data.currentIndex === this.data.total - 1) {
      this.onSubmit();
      return;
    }
    this.updateIndex(this.data.currentIndex + 1);
  },

  updateIndex(idx) {
    const currentQuestion = this.data.questions[idx];
    this.setData({
      currentIndex: idx,
      currentQuestion,
      currentAnswer: this.data.answers[currentQuestion.id] !== undefined ? this.data.answers[currentQuestion.id] : null,
      progress: Math.round(((idx + 1) / this.data.total) * 100),
    });
    this.persistState(idx);
  },

  persistState(idx = this.data.currentIndex, answers = this.data.answers) {
    tt.setStorageSync(STORAGE_KEY(this.data.quizId), {
      index: idx,
      answers,
    });
  },

  clearNextTimer() {
    if (nextTimer) {
      clearTimeout(nextTimer);
      nextTimer = null;
    }
  },

  onUnload() {
    this.clearNextTimer();
  },

  async onSubmit() {
    for (const q of this.data.questions) {
      if (this.data.answers[q.id] === undefined) {
        tt.showToast({ title: `第 ${this.data.questions.indexOf(q) + 1} 题未答`, icon: 'error' });
        return;
      }
    }

    const answers = this.data.questions.map(q => ({ qid: q.id, choice: this.data.answers[q.id] }));

    tt.showLoading({ title: '正在分析...', mask: true });
    try {
      const result = await submitQuiz({ quizId: this.data.quizId, answers });
      tt.removeStorageSync(`quiz_${this.data.quizId}`);
      tt.removeStorageSync(STORAGE_KEY(this.data.quizId));
      tt.setStorageSync(`result_${result.quizId}`, result);
      tt.redirectTo({
        url: `/pages/result/result?quizId=${result.quizId}`,
        complete: () => tt.hideLoading(),
      });
    } catch (err) {
      tt.hideLoading();
      tt.showModal({ title: '提交失败', content: err.message, showCancel: false });
    }
  },
});
