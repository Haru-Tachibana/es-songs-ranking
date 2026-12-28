# 个人向es歌曲喜好表

给《偶像梦幻祭2》的歌排名、写评语，再导出成图片。

非官方、非营利、同好交流。

## 功能

- 每个组合选出最喜欢的 3 首，红月、洗牌、联合共演和 Special 可以选 6 首
- 拖动调整名次
- 给每首歌写 100 字以内的评语
- 导出喜好表和乐评表

昵称、排名和评语只存在自己的浏览器里，不会上传。换浏览器、换设备或清除浏览器数据后就看不到了。

## 项目创作者

🦉爪々 [ShibuyaRan](https://github.com/ShibuyaRan) — 原版设计与开发、策划及素材数据整理

Ruka [Haru-Tachibana](https://github.com/Haru-Tachibana) — 架构重组、界面设计与优化、功能开发及性能优化

## 更新歌曲

加歌、加组合的步骤见[更新歌曲和组合](docs/更新歌曲.md)。

## 本地预览

装好 [Node.js](https://nodejs.org/)，在项目文件夹里运行：

```sh
npm start
```

然后打开 http://localhost:8080 。直接双击 `index.html` 打不开。

`npm run check` 检查歌曲数据有没有写错。提交到 GitHub 后也会自动检查。

`npm run compare` 和 Ensemble Stars Wiki 对比，列出网站还没有的歌。

## 文件

| 位置 | 内容 |
|---|---|
| `data/` | 事务所、组合和歌曲 |
| `assets/` | 封面、logo 和字体 |
| `js/`、`css/` | 页面代码，不需要构建 |
| `docs/` | 更新说明 |

## 版权

游戏名称、logo、歌曲名称和封面的知识产权归各自权利人所有，请勿用于商业用途。完整声明在网站底部的「版权及使用声明」里。

字体都是开源字体，来源和许可证见[字体说明](assets/fonts/README.md)。
