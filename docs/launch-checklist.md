# 抖音小程序上线审核清单

## 0. 上线前自检

- [ ] 后端 31 测试全过 (`npm test`)
- [ ] Lint 干净 (`npm run lint`)
- [ ] 题库内容已由专业心理团队审核
- [ ] 文案过 `compliancer.checkText` 无 BANNED_TERMS 命中
- [ ] 题库运营期完整 (MBTI 200, SBTI 150, etc.)

## 1. 资质准备

### 1.1 主体
- [ ] **企业主体** (个人主体无法上架心理类)
- [ ] 营业执照 (经营范围包含"心理咨询"或"健康咨询")
- [ ] 对公账户 (用于收款)

### 1.2 资质
- [ ] ICP 备案 (服务器在国内必须)
- [ ] 公安备案 (国内服务上线 30 天内)
- [ ] 软著 (可选但建议)
- [ ] 心理类目特殊资质 (如需)

### 1.3 域名
- [ ] 购买域名 (建议 `.com` 或 `.cn`)
- [ ] HTTPS 证书 (Let's Encrypt 或阿里云免费证书)
- [ ] 域名 ICP 备案

## 2. 服务器部署

- [ ] 服务器选国内 (阿里云/腾讯云华东)
- [ ] 安装 Node.js 20+
- [ ] 配置 systemd 服务
- [ ] nginx 反向代理
- [ ] 防火墙开 80/443
- [ ] 后端 `/health` 返回 200
- [ ] 上 https://your-domain.com/api/quiz/start 测试

### nginx 配置示例
```nginx
server {
  listen 443 ssl;
  server_name your-domain.com;
  
  ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
  
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

## 3. 抖音开发者后台配置

1. 登录 [抖音开发者平台](https://developer.open-douyin.com/)
2. 创建小程序，填写基本信息
3. **类目选择**: 心理类 → 心理健康/测评
4. 上传资质材料
5. **服务器域名白名单**: 添加 `your-domain.com` 到 request 合法域名
6. **业务域名**: 添加 (用于 webview)
7. **用户协议 + 隐私政策链接**: 填 `https://your-domain.com/agreement/user-agreement.html`

## 4. 协议与合规

- [ ] `docs/agreement/user-agreement.html` 内容完整
- [ ] `docs/agreement/privacy-policy.html` 内容完整
- [ ] 部署到生产服务器可访问
- [ ] 协议内无违规词

## 5. UI 合规检查

- [ ] 首页有常驻/可见的免责声明
- [ ] 答题页无耸动文案
- [ ] 结果页强制底部有免责
- [ ] 分享图有"仅供参考"小字
- [ ] 不收集手机号/身份证/位置
- [ ] 首次进入弹窗要求用户勾选《用户协议》+《隐私政策》
- [ ] 退出再进不强制重新勾选 (Storage 标记)

## 6. 提交审核

1. 抖音开发者工具 → 上传代码
2. 填写版本号和备注
3. 提交审核
4. **测试账号**: 给审核员提供一个能跑完整测试的抖音号
5. 等待 1-3 工作日

### 常见拒审原因
- ❌ 标题用"测出你的XX"等耸动词 → 改为"参考性测试"
- ❌ 文案含"治疗/治愈/诊断" → 用 `compliancer` 过滤
- ❌ 未提供测试账号 → 必填
- ❌ 服务器域名未配置白名单 → 提前加
- ❌ 协议链接 404 → 上线前 curl 验证
- ❌ 收集不必要信息 → 不收手机号/位置

## 7. 审核通过后

- [ ] 发布正式版
- [ ] 监控后端日志 (Pino)
- [ ] 监控 Sentry (前端报错)
- [ ] 关注用户反馈
- [ ] 准备题库运营更新流程

## 8. 后续运营

- [ ] 每周查看审核驳回原因
- [ ] 题库月度更新 (新题/季节性题)
- [ ] 文案季度过合规检查
- [ ] 复盘分享率/完成率指标
