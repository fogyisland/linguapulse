LinguaPulse · 微信收款码目录
================================

本目录存放「关于项目」页面展示的微信收款码图片。

推荐方式（无需重新打包）：
  1. 登录门户 → 管理后台 → 站点配置 → 关于页与捐赠设置；
  2. 选择 PNG / JPEG / WebP 图片（≤ 1 MB）后点击「上传收款码」；
  3. 上传成功后关于页立即展示该二维码。

手工放置方式：
  把图片重命名为 wechat-qr.png（或 wechat-qr.jpg / wechat-qr.webp）放入本目录，
  随后在管理后台把「在关于页展示捐助入口」打开并保存即可显示。
  注意：手工放置的图片不会自动同步到 siteSettings.donation.qrUrl 的审计记录，
  但服务端每次请求都会重新探测本目录，因此仍然会被正确展示。

服务端路由：GET /assets/donation/wechat-qr.<ext>
目录可通过环境变量 DONATION_DIR 覆盖（默认 server/assets/donation）。
