const FEEDBACK_KEY = 'local_feedback_items';
const FEEDBACK_EMAIL = 'ouyangmin125@gmail.com';

function formatTime(value) {
  try {
    return new Date(value).toLocaleString();
  } catch (err) {
    return '';
  }
}

function normalizeHistory(items) {
  return (Array.isArray(items) ? items : []).map(item => ({
    ...item,
    createdAtText: formatTime(item.createdAt),
  }));
}

function feedbackToText(item) {
  return [
    '自我探索小程序意见反馈',
    '',
    `时间: ${formatTime(item.createdAt)}`,
    `类型: ${item.quizType || '未关联'}`,
    `测试ID: ${item.quizId || '无'}`,
    `联系方式: ${item.contact || '未填写'}`,
    '',
    '反馈内容:',
    item.content,
  ].join('\n');
}

function openEmailDraft(item) {
  const subject = encodeURIComponent('自我探索小程序意见反馈');
  const body = encodeURIComponent(feedbackToText(item));
  const schema = `mailto:${FEEDBACK_EMAIL}?subject=${subject}&body=${body}`;
  if (tt.openSchema) {
    tt.openSchema({
      schema,
      fail: () => {
        tt.showModal({
          title: '已复制反馈内容',
          content: `当前环境无法直接打开邮件客户端，请粘贴内容发送到 ${FEEDBACK_EMAIL}`,
          showCancel: false,
          confirmText: '知道了',
        });
      },
    });
  } else {
    tt.showModal({
      title: '已复制反馈内容',
      content: `当前环境无法直接打开邮件客户端，请粘贴内容发送到 ${FEEDBACK_EMAIL}`,
      showCancel: false,
      confirmText: '知道了',
    });
  }
}

Page({
  data: {
    content: '',
    contact: '',
    canSubmit: false,
    quizId: '',
    quizType: '',
    history: [],
  },

  onLoad(query) {
    const history = normalizeHistory(tt.getStorageSync(FEEDBACK_KEY));
    this.setData({
      quizId: query.quizId || '',
      quizType: query.type || '',
      history,
    });
  },

  onContentInput(e) {
    const content = e.detail.value || '';
    this.setData({ content, canSubmit: content.trim().length > 0 });
  },

  onContactInput(e) {
    this.setData({ contact: e.detail.value || '' });
  },

  onSubmit() {
    const content = this.data.content.trim();
    if (!content) {
      tt.showToast({ title: '请先填写反馈', icon: 'error' });
      return;
    }

    const item = {
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
      content,
      contact: this.data.contact.trim(),
      quizId: this.data.quizId,
      quizType: this.data.quizType,
      createdAt: new Date().toISOString(),
    };
    const prev = tt.getStorageSync(FEEDBACK_KEY) || [];
    const next = [item, ...prev].slice(0, 30);
    tt.setStorageSync(FEEDBACK_KEY, next);
    const text = feedbackToText(item);
    if (tt.setClipboardData) {
      tt.setClipboardData({ data: text });
    }

    this.setData({
      content: '',
      contact: '',
      canSubmit: false,
      history: normalizeHistory(next),
    });

    openEmailDraft(item);
  },

  onCopyAll() {
    const history = tt.getStorageSync(FEEDBACK_KEY) || [];
    if (!history.length) return;

    const text = history.map((item, index) => {
      return `#${index + 1}\n${feedbackToText(item)}`;
    }).join('\n\n');

    if (tt.setClipboardData) {
      tt.setClipboardData({ data: text });
    }
    tt.showToast({ title: '已复制反馈文本', icon: 'success' });
  },
});
