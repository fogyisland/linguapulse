# 灵光英语 · 生产发布步骤（可直接复制粘贴）

> 本次发布包 **不含 asset（绘本插图等静态资源）**，体积只有几十 MB。
> 前提：服务器上已经存在上一版的 `assets/` 目录（绘本插图 3752 个文件）。
> 若服务器是全新安装，请改用完整包 `Up/server.rar`（含 assets，446 MB）。

---

## 0. 变量（改成你的实际路径）

```bash
APP_DIR=/opt/linguapulse/server     # Node 服务的安装目录（含 src/ data/ .env）
PKG=/root/linguapulse-server.zip    # 上传后的发布包路径
```

---

## 1. 上传并解压（覆盖式，不动 assets / .env / data）

```bash
cd "$APP_DIR"
cp -a src /root/backup-src-$(date +%F-%H%M)
unzip -o "$PKG" -d "$APP_DIR"
```

发布包内含 `src/ docs/ scripts/ sql/ seeds/ test/ data/wordlists/ package.json
package-lock.json .env.example`，**不含** `assets/`、`node_modules/`、`data/db.json`、
`data/init-state.json`、`data/tts-cache/`、`.env` —— 所以线上数据与绘本插图都不会被覆盖。

## 2. 依赖（首次或 package.json 变动时才需要）

```bash
cd "$APP_DIR"
npm install --omit=dev          # 运行期只依赖 mysql2
```

> `sharp` 是 devDependency，只在本地跑导入/生成脚本时需要；服务器不需要。

## 3. 重启 Node

```bash
cd "$APP_DIR"
pm2 restart linguapulse --update-env    # 用 pm2
# 或 systemctl restart linguapulse       # 用 systemd
```

启动日志应出现：`灵光英语 storage: MySQL` 与 `灵光英语 Cloud listening on http://localhost:8787`。

## 4. 应用 nginx 配置（真实 IP 修复的关键一步）

```bash
cp nginx-english.docsop.com.conf /etc/nginx/conf.d/english.docsop.com.conf
# 改掉里面的 ssl_certificate / ssl_certificate_key 路径
nginx -t && systemctl reload nginx
```

配置要点（完整内容见同目录 `nginx-english.docsop.com.conf`）：

| 指令 | 作用 |
|---|---|
| `proxy_set_header X-Real-IP $remote_addr;` | 把真实访客 IP 传给 Node |
| `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` | 追加真实 IP；Node 取**最右侧**一项，客户端伪造的最左侧无效 |
| `client_max_body_size 100m;` | 后台「绘本导入包（ZIP）」上传上限 96 MB |
| `proxy_read_timeout 120s;` | Edge / Piper 语音合成耗时较久 |

> 静态资源（`/assets/` 绘本插图、`/portal-assets/` 前端包）由 Node 自己提供，
> **nginx 不需要配置任何 assets 目录**，全部回源 `127.0.0.1:8787`。

## 5. 验证

```bash
# 5.1 本机服务活着
curl -s http://127.0.0.1:8787/health

# 5.2 外部网络访问，检查后台「登录与注册日志」里的 IP
#     应当是访客的真实公网 IP，而不是 127.0.0.1
```

可选：临时打开发布包 nginx 配置里注释掉的 `location = /ip_debug`，
用外部网络访问 `https://english.docsop.com/ip_debug`，
确认 `remote_addr` 是你的公网 IP（**验证完请删掉该 location**）。

如果 `remote_addr` 显示的是 CDN / 负载均衡的地址，说明 nginx 前面还有一层代理，
需要在 nginx 里启用 realip 模块（配置里有注释示例），否则日志里记的是 CDN 节点 IP。

---

## 6. 本次发布内容

### 6.1 绘本导入包（后台统一入口）

- 后台 **内容 → 内容校对 → 顶部「绘本导入包（ZIP）」面板**：选 ZIP → 预检 → 正式导入
- 接口：`POST /api/admin/stories/import?dryRun=1|0&overwrite=1`、`GET /api/admin/stories/pack-spec`
- 打包规范：`docs/picture-book-pack.md`（后台同页可下载）
- 新增文件：`src/zip_reader.js`、`src/story_pack.js`、`src/web_ui/client_admin_stories.js`
- 同名绘本默认跳过，勾选「覆盖同名绘本」才整本替换

> 注意：**JSON 存储部署无法导入绘本**（内置绘本是只读种子），需要 MySQL 存储。

### 6.2 真实访客 IP（后台日志 / 按 IP 限流）

- `src/http_helpers.js` 的 `getClientIp()` 改为按对端分级信任：
  回环对端自动采信转发头（同机 Nginx 无需配置）、私网对端需 `TRUST_PROXY=1`、
  公网对端永不采信；取值统一取 X-Forwarded-For 最右侧的非私网项
- 连带修复：此前所有访客共用同一个按 IP 的限流桶，一人输错密码会挡住其他人

### 6.3 其他

- GRE / 托福词库（9984 / 10377 词）已随 `data/wordlists/` 一起发布
- 四六级筛选合并为一个「4-6 级」
- 全站界面体检修复、PWA、AI 模型从端点提取、站点设置重构等（详见 `MEMORY.md` §6.7x–§6.80）

## 7. 回滚

```bash
cd "$APP_DIR"
rm -rf src && cp -a /root/backup-src-YYYY-MM-DD-HHMM src
pm2 restart linguapulse --update-env
```
