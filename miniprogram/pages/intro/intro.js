const { QUIZ_META } = require('../../types/quiz');
const { startQuiz } = require('../../services/api');

const QUIZ_VISUAL = {
  mbti: { emoji: '🎭', gradient: 'linear-gradient(135deg, #3f8f86 0%, #5a7fbe 100%)' },
  sbti: { emoji: '🌟', gradient: 'linear-gradient(135deg, #e97661 0%, #c96b8f 100%)' },
  attachment: { emoji: '💝', gradient: 'linear-gradient(135deg, #d97a86 0%, #d9a441 100%)' },
  split: { emoji: '🪞', gradient: 'linear-gradient(135deg, #5d8bc8 0%, #6fb49d 100%)' },
  sleep: { emoji: '🌙', gradient: 'linear-gradient(135deg, #6776a8 0%, #9c8fbd 100%)' },
  wellness: { emoji: '🌿', gradient: 'linear-gradient(135deg, #56a07a 0%, #8ac6a4 100%)' },
};

Page({
  data: {
    type: '',
    quizName: '',
    quizDesc: '',
    quizEmoji: '',
    quizGradient: '',
    sizeOptions: [],
    selectedSize: 0,
    canStart: false,
    starting: false,
  },

  onLoad(query) {
    const type = query.type;
    const meta = QUIZ_META[type];
    const visual = QUIZ_VISUAL[type];
    if (!meta || !visual) {
      tt.showToast({ title: '未知测试类型', icon: 'error' });
      tt.navigateBack();
      return;
    }

    const sizeOptions = meta.pickSize.map((value, idx) => {
      const isShort = meta.pickSize.length > 1 && idx === 0;
      return {
        value,
        time: isShort ? '约 2-3 分钟' : '约 8-10 分钟',
        tag: isShort ? '快速版' : '完整版',
        badge: isShort ? '推荐' : '完整',
        badgeClass: isShort ? 'fast' : 'full',
      };
    });

    this.setData({
      type,
      quizName: meta.name,
      quizDesc: meta.desc,
      quizEmoji: visual.emoji,
      quizGradient: visual.gradient,
      sizeOptions,
    });
  },

  onSelectSize(e) {
    const selectedSize = Number(e.currentTarget.dataset.size);
    const canStart = selectedSize > 0 && !this.data.starting;
    this.setData({
      selectedSize,
      canStart,
    });
  },

  async onStart() {
    if (this.data.starting) return;
    if (!this.data.selectedSize) {
      tt.showToast({ title: '请先选择题数', icon: 'error' });
      return;
    }
    if (!this.data.type) return;

    this.setData({ starting: true });
    this.setData({ canStart: false });
    tt.showLoading({ title: '准备题目...' });
    try {
      const res = await startQuiz(this.data.type, Number(this.data.selectedSize));
      tt.setStorageSync(`quiz_${res.quizId}`, res);
      tt.redirectTo({
        url: `/pages/quiz/quiz?quizId=${res.quizId}`,
        complete: () => tt.hideLoading(),
      });
    } catch (err) {
      tt.hideLoading();
      tt.showModal({
        title: '出错了',
        content: err.message || '请稍后重试',
        showCancel: false,
      });
    }
    const canStart = !!this.data.selectedSize;
    this.setData({
      starting: false,
      canStart,
    });
  },
});
