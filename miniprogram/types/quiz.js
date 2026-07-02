const QUIZ_META = {
  mbti: { name: 'MBTI 性格类型', poolSize: 200, pickSize: [60, 80], desc: '基于 4 维度人格倾向的参考性测试' },
  sbti: { name: 'SBTI 性格类型', poolSize: 150, pickSize: [50], desc: '5 维度人格倾向参考' },
  attachment: { name: '依恋类型倾向', poolSize: 100, pickSize: [40], desc: '亲密关系中的依恋模式倾向' },
  split: { name: '自我觉察倾向', poolSize: 100, pickSize: [40], desc: '内在一致性倾向参考' },
  sleep: { name: '睡眠质量评估', poolSize: 80, pickSize: [30], desc: '近 2 周睡眠情况参考' },
  wellness: { name: '心理健康建议', poolSize: 20, pickSize: [20], desc: '短问卷, 给出日常建议' },
};

module.exports = {
  QUIZ_META,
};
