Page({
  data: {
    adUnitId: '',
    banners: [
      {
        label: '人格测试',
        title: '看见你的真实倾向',
        desc: 'MBTI / SBTI 多维度自我探索',
        badge: 'TEST',
        theme: 'banner-theme-a',
      },
      {
        label: '睡眠建议',
        title: '给夜晚一点松弛感',
        desc: '记录近两周状态，获得温和参考建议',
        badge: 'SLEEP',
        theme: 'banner-theme-b',
      },
      {
        label: '心理治愈',
        title: '把情绪慢慢放平',
        desc: '依恋、自我觉察和日常心理建议',
        badge: 'CARE',
        theme: 'banner-theme-c',
      },
    ],
    quizList: [
      {
        type: 'mbti',
        name: 'MBTI 性格类型',
        desc: '基于 4 维度人格倾向的参考性测试',
        icon: '🎭',
        gradient: 'linear-gradient(135deg, #3f8f86 0%, #5a7fbe 100%)',
        delay: 0,
      },
      {
        type: 'sbti',
        name: 'SBTI 性格类型',
        desc: '5 维度人格倾向参考',
        icon: '🌟',
        gradient: 'linear-gradient(135deg, #e97661 0%, #c96b8f 100%)',
        delay: 80,
      },
      {
        type: 'attachment',
        name: '依恋类型倾向',
        desc: '亲密关系中的依赖模式倾向',
        icon: '💝',
        gradient: 'linear-gradient(135deg, #d97a86 0%, #d9a441 100%)',
        delay: 160,
      },
      {
        type: 'split',
        name: '自我觉察倾向',
        desc: '内在一致性倾向参考 (科普问卷)',
        icon: '🪞',
        gradient: 'linear-gradient(135deg, #5d8bc8 0%, #6fb49d 100%)',
        delay: 240,
      },
      {
        type: 'sleep',
        name: '睡眠质量评估',
        desc: '近 2 周睡眠情况参考',
        icon: '🌙',
        gradient: 'linear-gradient(135deg, #6776a8 0%, #9c8fbd 100%)',
        delay: 320,
      },
    ],
  },

  onSelect(e) {
    const type = e.currentTarget.dataset.type;
    tt.navigateTo({
      url: `/pages/intro/intro?type=${type}`,
    });
  },
});
