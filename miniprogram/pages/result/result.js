const { exportResultText } = require('../../services/api');

const DIM_LABEL_RE = /^(.+?)\s*\/\s*(.+)$/;

Page({
  data: {
    result: null,
  },

  onLoad(query) {
    const quizId = query.quizId;
    const result = tt.getStorageSync(`result_${quizId}`);
    if (!result) {
      tt.showToast({ title: '结果已过期', icon: 'error' });
      setTimeout(() => tt.navigateBack({ delta: 2 }), 1500);
      return;
    }

    const dimensions = (result.dimensions || []).map((d) => {
      const m = d.name.match(DIM_LABEL_RE);
      return {
        ...d,
        leftLabel: m ? m[1].trim() : d.name,
        rightLabel: m ? m[2].trim() : '',
      };
    });

    this.setData({ result: { ...result, dimensions } });
  },

  onShare() {
    if (!this.data.result) return;
    tt.navigateTo({
      url: `/pages/share/share?quizId=${this.data.result.quizId}`,
    });
  },

  onRetry() {
    if (!this.data.result) return;
    tt.redirectTo({
      url: `/pages/intro/intro?type=${this.data.result.type}`,
    });
  },

  onHome() {
    tt.reLaunch({ url: '/pages/home/home' });
  },

  onFeedback() {
    const suffix = this.data.result ? `?quizId=${this.data.result.quizId}&type=${this.data.result.type}` : '';
    tt.navigateTo({ url: `/pages/feedback/feedback${suffix}` });
  },

  onExportText() {
    if (!this.data.result) return;
    const exported = exportResultText(this.data.result);

    if (tt.setClipboardData) {
      tt.setClipboardData({ data: exported.text });
    }

    tt.showModal({
      title: exported.ok ? '已导出 TXT' : '已复制结果',
      content: exported.ok
        ? `结果文本已保存到本地文件, 并已复制到剪贴板。\n${exported.filePath}`
        : `当前环境无法直接写入文件, 已复制可读文本。\n${exported.error || ''}`,
      showCancel: false,
      confirmText: '知道了',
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
