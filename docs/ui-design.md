# UI 设计系统

本项目使用现代化的 Glassmorphism + 渐变紫蓝主题, 参考 Linear / Vercel / Stripe 设计语言.

## 配色

| Token | 值 | 用途 |
|---|---|---|
| `--color-primary` | `#6366f1` | 主色 (indigo-500) |
| `--color-primary-dark` | `#4f46e5` | hover/active |
| `--color-accent` | `#ec4899` | 强调 (pink-500) |
| `--gradient-hero` | `135deg, #667eea, #764ba2, #f093fb` | Hero 区背景 |
| `--gradient-button` | `135deg, #6366f1, #8b5cf6, #ec4899` | 按钮渐变 |
| `--color-text` | `#1f2937` | 主文字 |
| `--color-text-soft` | `#6b7280` | 次文字 |
| `--color-text-muted` | `#9ca3af` | 弱化文字 |

## 视觉风格

### Glassmorphism 玻璃拟态
- 半透明白底: `rgba(255, 255, 255, 0.7~0.85)`
- `backdrop-filter: blur(20-30rpx)`
- 1rpx 浅色边框
- 柔和阴影

### 渐变
- 主按钮: 紫蓝粉三色斜向渐变
- Hero 区: 紫蓝粉大渐变 + 浮动 blob
- 进度条: 同按钮渐变
- 强调文字: `-webkit-background-clip: text`

### 微动效
- 入场: `fadeIn 0.4s ease-out`, 卡片级 stagger (80ms 间隔)
- 按钮 hover: shimmer 扫光 2.5s 循环
- 选项选中: scale(1.01) + glow 阴影
- Hero blob: 6-8s 浮动 + 4s pulse
- 进度条尾部: 1.5s 脉冲光晕

## 5 页设计

### home (首页)
- 480rpx Hero 区, 渐变 + 浮动 orb + 大标题
- 玻璃态免责声明卡 (悬浮在 Hero 底部)
- 5 个测试入口卡: emoji + 渐变图标 + 名称 + 描述 + 箭头
- 卡片 staggered 渐入

### intro (介绍)
- 大号 emoji 图标 (140rpx 渐变圆角方块)
- 题目数量选择: 大字 + 渐变数字 + 选中态光晕
- "测试须知" 信息卡
- 大号渐变 CTA 按钮 + shimmer 动效

### quiz (答题)
- 顶部进度: 大号渐变数字 + 渐变进度条 + 尾部光晕
- 玻璃态题目卡: 题号徽章 + 大号题干
- 二选一选项: 渐变圆形 A/B + 选中态 ring
- 李克特 5 点: 圆点 + 文字
- 双按钮导航: ghost 上一题 + primary 下一题

### result (结果)
- 520rpx Hero: 渐变 + orb + 大号结果 code (160rpx, 弹性入场动画)
- 维度条: 双向渐变条 + 中线 + 百分比
- 通用问卷: 大号分数 96rpx 渐变
- 分析/建议: 玻璃卡 + 编号徽章
- 强制免责: 黄色信息条
- 双 CTA: 主分享 + 双按钮 row (重做/回首页)

### share (分享)
- 全屏渐变卡: 紫蓝粉 hero + 双 orb
- 浮动星星装饰 (twinkle 动画)
- 大号 emoji + 标签 + 结果 code
- 装饰性 QR (3 角 + 中心 label)
- "本结果仅供参考" 免责小字

## 字体系统

| Token | 字号 | 用途 |
|---|---|---|
| `--font-xs` | 22rpx | 注脚/标签 |
| `--font-sm` | 26rpx | 次要文字 |
| `--font-base` | 30rpx | 正文 |
| `--font-md` | 34rpx | 标题 |
| `--font-lg` | 42rpx | 章节标题 |
| `--font-xl` | 56rpx | 页面标题 |
| `--font-2xl` | 80rpx | 大数字 |
| `--font-hero` | 120rpx | Hero 数字 |
| 结果 code | 160rpx | 结果展示 |

## 间距

`--space-xs/sm/md/lg/xl/2xl = 8/16/24/32/48/64 rpx`

## 圆角

`--radius-sm/md/lg/full = 12/20/28/9999 rpx`

## 阴影

`--shadow-sm/md/lg = 三级阴影`
`--shadow-glow = 主色光晕 (用于选中态)`
