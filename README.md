# 今天也喜欢你 💌

一个写给王怡览（苦瓜脸 / 好吃鬼）的温柔互动小站「小苦瓜甜甜屋」。纯静态 HTML、CSS、JavaScript，无需后端、依赖安装或构建，也不会向第三方发送访客数据。

## 这一版怎么玩

- 心动相册：18 张照片，自动轮播（约 4.5 秒一张）、暂停、上一张/下一张、缩略图、手机横向滑动、键盘方向键、点击放大以及本地收藏；手动翻阅会暂停自动播放。
- 苦瓜脸补给站：点击收集五颗糖，每颗都有不同的安慰与甜蜜动画。
- 好吃鬼甜品游戏：随机洗牌、找四对相同甜品，通关后可拆开隐藏告白。
- 专属情书、心情补给、随机情话、心动兑换券继续保留。

系统开启「减少动态效果」时，相册默认暂停，动画也会减少。

## 本地打开

双击 `index.html` 即可预览。也可在此目录启动本地服务器：

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

再访问 `http://127.0.0.1:8000`。按 Ctrl+C 停止服务器。

## 改成你们自己的甜蜜小站

用编辑器打开 `config.js`：

- `herName`：女朋友的名字（当前为王怡览）。
- `yourName`：你的昵称（情书落款）。
- `letter`：情书内容，每项是一段。
- `moods`：四种心情的回复。
- `surprises`：随机情话，每次抽取都尽量不重复。
- `coupons`：你愿意亲自兑现的心动约定。
- `galleryCaptions`：相册中每张照片的文字。
- `snacks`：翻牌游戏中的四种甜品。

原始照片位于 `images/`，没有被修改。网页显示的是 `assets/gallery/` 中压缩后、移除原始 EXIF 元数据的相册副本，图片清单位于 `gallery.js`。目录内的原视频没有加入网页。若要增加照片，需要生成新网页副本并更新 `gallery.js`（可同时补充 `galleryCaptions`）。

**公开发布前请征得王怡览对姓名和照片公开展示的同意。** GitHub Pages 不是私密相册，仓库和网站的照片都可能被他人访问或下载。原始图片目录已被 `.gitignore` 排除；如果手动上传文件，不要上传 `images/`。收藏照片与兑换券状态仅保存在访客浏览器本地，不同步、不发送通知。

## 发布到 GitHub Pages

1. 登录 GitHub，创建一个新的 **Public** 仓库，例如 `today-i-love-you`。
2. 在仓库的 **Add file → Upload files** 上传本目录下的网页文件（`index.html`、`style.css`、`config.js`、`gallery.js`、`script.js`、`interactions.js`、`.nojekyll`）和 `assets` 文件夹；不要上传 `images/` 原图目录。确保 `index.html` 位于仓库根目录，而不是额外套一层 `today-i-love-you`。也可以用 Git 推送（已用 `.gitignore` 排除原图）。提交到 `main` 分支。
3. 进入仓库 **Settings → Pages**。
4. 在 **Build and deployment** 的 Source 选择 **Deploy from a branch**，分支选 `main`，目录选 `/ (root)`，保存。
5. 等待 GitHub Pages 发布完成，页面上会显示访问地址。通常为 `https://你的用户名.github.io/today-i-love-you/`。

如果使用 Git 命令行，在本目录执行（先把用户名替换成自己的，并确保已创建空仓库）：

```powershell
git init
git add .
git commit -m "A little love letter"
git branch -M main
git remote add origin https://github.com/你的用户名/today-i-love-you.git
git push -u origin main
```

然后执行上述 Pages 设置。所有资源都是相对路径，支持 GitHub Pages 的项目子路径。

## 文件结构

```
today-i-love-you/
├── index.html
├── style.css
├── config.js
├── gallery.js
├── script.js
├── interactions.js
├── .gitignore
├── .nojekyll
├── README.md
├── images/              # 本地原图及视频，不用于网站发布
└── assets/
    ├── heart.svg
    ├── love-letter.svg
    └── gallery/         # 网页照片及缩略图
```

支持手机与桌面布局、键盘操作、减少动态效果设置。插画为本项目内独立 SVG，不依赖外链。
