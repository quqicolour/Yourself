const QUIZ_EMOJI = {
  mbti: '🎭',
  sbti: '🌟',
  attachment: '💝',
  split: '🪞',
  sleep: '🌙',
  wellness: '🌿',
};

Page({
  data: {
    result: null,
    quizEmoji: '✨',
  },

  onLoad(query) {
    const result = tt.getStorageSync(`result_${query.quizId}`);
    if (!result) {
      tt.showToast({ title: '结果已过期', icon: 'error' });
      setTimeout(() => tt.navigateBack(), 1500);
      return;
    }
    this.setData({
      result,
      quizEmoji: QUIZ_EMOJI[result.type] || '✨',
    });
  },

  onSaveImage() {
    tt.showModal({
      title: '保存结果图',
      content: '请使用系统截图功能保存 (iOS: 电源+音量; Android: 电源+音量下)',
      showCancel: false,
      confirmText: '我知道了',
    });
  },

  onShareAppMessage() {
    if (!this.data.result) return { title: '自我探索 - 专业参考性人格测试' };
    return {
      title: this.data.result.shareText,
      path: '/pages/home/home',
    };
  },
});
