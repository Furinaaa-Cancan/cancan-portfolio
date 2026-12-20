# Cancan

**AI Agent 全栈开发者 · REM Lab 创始人 / 独立 PI**

围绕真实业务构建 AI 产品，也围绕热爱开展角色创作与声音实验。

**中文** · [English](README.en.md)

**[访问个人网站 ↗](https://furinaaa-cancan.github.io/cancan-portfolio/)**

公网地址：https://furinaaa-cancan.github.io/cancan-portfolio/

## Selected Work

### 法律广告合规 Agent

面向律所广告合规审核的 AI 工作台，将 AI 初稿之后的查证、修订、签认与正式交付串成完整工作流。

项目与上海中申律师事务所合作推进。律师团队提供业务规则、真实审核样本与专业反馈，我负责产品设计、AI 工作流、全栈开发、系统集成、评测与部署。

关注的核心问题，是如何让 AI 的判断有据可查，让修改受到约束，让结果能够进入真实业务。

[查看项目 ↗](https://furinaaa-cancan.github.io/cancan-portfolio/projects/legal-ai/)

### REM Lab

**Resonance · Embodiment · Musicality**

Glass Bead Academy 的独立课题组，由 Cancan 发起，围绕虚拟角色的形象、声音与音乐表达开展研究与创作。

**Live2D · 纯 AI 制作**

面向直播与自媒体内容创作，用 Codex 从零探索原画、分层、建模与动态表达。关注角色辨识度、表情口型、动作控制，以及夸张、有趣的内容表现。

**AI 语音 · 角色声音**

围绕语料构建、角色语音合成与多语言表达，探索音色一致性、发音自然度与情感表现。

**AI 翻唱 · 音乐表达**

从人声分离、音色转换到逐句修整与混音，通过对照试听持续改进作品。

目前已积累 Live2D 虚拟角色、果冻眼、四角合成、完整头发、AI 翻唱等系列实践，也开展 3D 互动场景等独立创作。

[查看 REM Lab 与作品集 ↗](https://furinaaa-cancan.github.io/cancan-portfolio/projects/rem-lab/)

## Glass Bead Academy

**让知识相遇，让创造回到生活。**

在代码、图像、声音与音乐之间寻找联系，以兴趣提出问题，以实验澄清想法，再将探索做成可以观看、聆听与交互的作品。

学院是自己开的，研究是认真做的。

## Join & Collaborate

REM Lab 欢迎因热爱而来的**实习生、研究生及研究协作者（Collaborators）**。

你可以带着已有作品，也可以带着一个想认真探索的问题。我们期待愿意动手、记录过程、交流判断，并持续完善作品的人。

联系：[cancansauce@163.com](mailto:cancansauce@163.com)

来信可以介绍你的背景、感兴趣的方向，以及希望一起完成的事情。

## About This Repository

本仓库维护个人网站的页面、样式、交互与展示素材，使用原生 HTML、CSS 和 JavaScript 构建。HTML 页面通过 GitHub Pages 发布，图片、视频、字体、CSS 和 JavaScript 均由阿里云 OSS 提供。资源更新流程见 [OSS 部署说明](tools/OSS_DEPLOY.md)。

| 路径 | 内容 |
| --- | --- |
| `index.html` | 个人简介与项目入口 |
| `projects/legal-ai/` | 法律广告合规 Agent 项目介绍 |
| `projects/rem-lab/` | REM Lab、作品集与学院理念 |
| `assets/` | 样式、脚本、字体与媒体素材 |
| `docs/` | 设计参考与相关说明 |

### 本地预览

已安装 Python 3 时，在仓库根目录运行：

```bash
python3 tools/preview.py 8767
```

浏览器打开 [http://127.0.0.1:8767/](http://127.0.0.1:8767/)。本地预览无需构建。预览默认从已发布的工程读取 DAW 媒体，并从独立站点载入冷饮工坊。已有本地素材时，可在启动命令后加上 `--daw-project "多轨工程目录"` 和 `--workshop "冷饮工坊仓库目录"`。服务会核对 DAW 发布版本。工坊使用该仓库的 `app/dist` 和 `fruit-atlas/models`。
