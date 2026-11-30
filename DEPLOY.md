# 部署指南

站点是纯静态的：五个 HTML + `assets/` 三个文件，没有任何构建步骤。
所有链接都是相对路径，因此放在域名根目录或子目录（如 `用户名.github.io/仓库名/`）都能正常工作。

---

## 方案对比

| 方案 | 网址 | 需要什么 | 耗时 | 国内访问 |
| --- | --- | --- | --- | --- |
| GitHub Pages | `用户名.github.io/仓库名` | 注册 GitHub，**不用装 git** | 5 分钟 | 一般，偶尔慢 |
| Netlify Drop | `随机名.netlify.app` | 注册 Netlify，拖拽上传 | 2 分钟 | 较好 |
| Vercel | `项目名.vercel.app` | 注册 Vercel | 3 分钟 | 较差，常被墙 |
| Cloudflare Pages | `项目名.pages.dev` | 注册 Cloudflare | 5 分钟 | 较好 |

**交作业推荐 GitHub Pages**：网址稳定、评委打开没有门槛、免费且不会过期。
**想最快拿到链接就选 Netlify Drop**。

---

## 方案 A：GitHub Pages（不用装 git）

1. 注册并登录 https://github.com
2. 右上角 `+` → **New repository**
   - Repository name 填 `fit`（或任意名）
   - 选 **Public**（Private 仓库不能开免费 Pages）
   - 不要勾选 Add a README
   - 点 **Create repository**
3. 在空仓库页面点 **uploading an existing file**
4. 把 `deploy.zip` 解压后，把 **里面的内容**（不是外层文件夹）整个拖进上传框
   - 必须包含：`index.html`、`diet.html`、`foods.html`、`exercises.html`、`plan.html`、`404.html`、`assets/`
   - 不要传 `_shots/`（截图目录，1.7MB，跟网站无关）
5. 底部点 **Commit changes**
6. 进仓库 **Settings** → 左侧 **Pages**
   - Source 选 **Deploy from a branch**
   - Branch 选 **main**，目录选 **/ (root)**，点 **Save**
7. 等 1–2 分钟，刷新该页面，顶部会出现
   `Your site is live at https://用户名.github.io/fit/`

**如果页面 404**：确认根目录下有 `index.html`（大小写敏感，不能是 `Index.html`）；确认 Pages 的分支是 `main`；再等两分钟，首次发布有延迟。

---

## 方案 B：Netlify Drop（最快）

1. 打开 https://app.netlify.com/drop
2. 把解压后的**整个文件夹**拖进去（含 `index.html` 那一层）
3. 几秒后得到 `https://xxx.netlify.app`
4. 注册账号即可把这个站点「认领」为永久站点，否则 24 小时后会被清理

`netlify.toml` 已经写好缓存和响应头，不用额外配置。

---

## 方案 C：任意静态托管 / 校园服务器

把以下文件上传到网站根目录即可，无需 Node、无需数据库：

```
index.html
diet.html
foods.html
exercises.html
plan.html
404.html
assets/style.css
assets/core.js
assets/data.js
```

Nginx 最小配置：

```nginx
server {
    listen 80;
    server_name fit.example.com;
    root /var/www/fit;
    index index.html;
    location / { try_files $uri $uri/ =404; }
}
```

---

## 部署前自检

- [ ] 根目录有 `index.html`，双击能打开首页
- [ ] 五个页面的导航都能互相跳转（没有 404）
- [ ] 填完数据后点「看饮食方案 →」，餐单能正常生成
- [ ] 手机浏览器打开，导航不溢出、卡片正常堆叠
- [ ] 没有把 `_shots/` 一起传上去

## 常见问题

**打开是空白页？** 浏览器按 F12 看 Console。如果是 `assets/... 404`，说明 `assets` 文件夹没传或被放进了子目录。

**改了数据但别的页面还是旧值？** 数据存在浏览器 localStorage，换设备或换浏览器需要重新填一次。

**想换域名？** GitHub Pages 在 Settings → Pages → Custom domain 填自己的域名，并在域名商处加一条 CNAME 记录。

---

## 关于临时公网链接

如果只需要当场演示（比如课堂展示、临时发给同学看），可以在本机起服务后开一条 SSH 反向隧道，不需要任何账号：

```bash
python -m http.server 8777 --bind 0.0.0.0
ssh -T -R 80:127.0.0.1:8777 nokey@localhost.run
```

终端会打印一个 `https://xxx.lhr.life` 地址。注意：

- 这个地址**随进程存在**，关掉终端就失效
- 免费版域名会定期轮换，且有带宽限速
- 只能用于演示，**不能作为作业提交链接**
