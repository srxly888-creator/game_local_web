# Game Local Web

基于 Flask + Vite/React 的本地/局域网游戏库管理界面。支持家长模式、年龄下限筛选、平台筛选（仅桌面解锁后）、标签筛选、笔记、纠错与重复标记，前端构建产物由 Flask 提供。

## 目录结构

- `app.py`：Flask 后端，提供 API、静态文件服务、家长模式密码校验、纠错/重复标记和笔记接口。
- `frontend/`：Vite + React 19 + TailwindCSS 4 + Framer Motion 前端工程。
- `games.db`：SQLite 数据库（启动时自动建表/导入 `game_data.js`）。
- `game_data.js`：初始游戏数据源（以 JS 赋值形式存储）。

## 主要功能

- **家长模式**：默认仅显示年龄 ≤7 的游戏；解锁后可按年龄下限、平台、年份、标签筛选。手机端隐藏家长模式控件，保持简洁。
- **标签筛选**：支持顶部选择及在卡片/表格标签上点击快速筛选。
- **笔记**：支持添加/修改多条笔记，标记“玩过/好玩”，移动端与桌面均可查看最新笔记摘要。
- **纠错与重复标记**：可对字段提交更正（保存旧值/新值到 `game_corrections` 以便回溯），或标记重复（前端隐藏，待审核）。
- **平台筛选**：家长模式解锁后默认“全平台”；未解锁默认 Xbox 并隐藏平台筛选。
- **移动端优化**：精简头部、筛选区，移动端重置按钮紧挨年份筛选。

## 后端 API（选摘）

- `GET /api/games`：返回游戏列表，包含 `pendingDelete`、`notes`。
- `POST /api/login`：家长模式密码校验（前端 SHA-256 后提交）。
- `PUT /api/password`：修改家长模式密码。
- `POST /api/games/<id>/notes` / `PUT /api/games/<id>/notes/<note_id>`：创建/更新笔记。
- `POST /api/games/<id>/correct`：字段纠错，保存旧值/新值到 `game_corrections`。
- `POST /api/games/<id>/flag_duplicate`：标记重复（置 `pending_delete=1`）。

## 本地运行

```bash
# 前端开发
cd frontend
npm install
npm run dev   # Vite dev server（默认代理 /api -> Flask 8000）

# 生产构建
npm run build

# 后端（提供 dist 静态资源 + API）
cd ..
python app.py
# 访问 http://localhost:8000 或 http://<LAN_IP>:8000
```

### 家长模式

- 默认密码 `1234`（SHA-256 存储，可在前端“修改家长密码”更新）。
- 未解锁：仅显示年龄 ≤7 的游戏，隐藏平台/年龄筛选。
- 解锁：显示全部筛选（年龄下限、平台、年份、标签），默认平台=全平台。

## 数据库说明

- `games`：核心数据（包含 `pending_delete`）。
- `game_notes`：笔记（played/fun 标记）。
- `game_corrections`：纠错/重复记录，含旧值/新值、动作类型（update/duplicate），用于审核与回溯。
- 启动时自动尝试将 `year` 规范为整数。

## 审核建议（家长模式下）

- 可在 DB 中查询 `game_corrections` 查看所有改动/重复标记，按需回滚或清理重复数据。
- 前端已隐藏 `pendingDelete=1` 的游戏，审核通过后可在数据库中删除对应 `games` 记录。

## 部署/访问

- Flask 已监听 `0.0.0.0:8000`，确保防火墙放行 8000 端口即可局域网访问。
- 前端构建产物在 `frontend/dist`，由 Flask 静态服务提供。

## 版本控制与云端

未在此环境执行 `git init/add/commit/push`（需本地 SSH/GitHub 凭据）。建议在本机执行：

```bash
git init
git add README.md app.py frontend
git commit -m "first commit"
git branch -M main
git remote add origin git@github.com:srxly888-creator/game_local_web.git
git push -u origin main
```

## 构建验证

- `npm run build`（frontend）—— 已通过。
