# CF-Workers-KomariProxy

`CF-Workers-KomariProxy` 是一个基于 Cloudflare Workers 的**轻量级安全反向代理网关**，专为 [Komari](https://www.google.com/search?q=https://github.com/KomariFox/Komari) 服务器监控探针设计。

通过在边缘节点拦截特定的敏感路径，本项目能够实现在**保持前台实时监控完全一致**的同时，**彻底封禁后台管理访问**，极大地提升了探针公开展示时的安全性。

---

## ✨ 核心特性

* 🔒 **全面安全封锁**：严格校验并拦截前端 `/admin` 以及后端管理 API `/api/admin` 路径。即使前端被绕过，后端接口也绝对无法连通。
* 🌐 **原生 WebSocket 支持**：完美透传 WebSocket 协议，确保前台节点的实时状态刷新、终端日志等功能不受任何影响。
* ⚡ **解决跨域与 Cookie 问题**：基于 Worker 域名与源站同主域的特性，天然规避了跨域（CORS）与 Cookie 共享问题，代理逻辑极其纯净。
* 🚀 **边缘部署**：利用 Cloudflare 全球网络，无感延迟，不占用源站额外性能。

---

## 🛠️ 部署步骤

### 1. 创建 Worker

登录 Cloudflare Dashboard，前往 **Workers & Pages** -> **Create Application** -> **Create Worker**。

### 2. 配置代码

将项目中的 `index.js`（或下方代码）复制到 Worker 编辑器中，并将 `ORIGIN_HOSTNAME` 修改为你的 **Komari 实际源站域名**：

```javascript
export default {
  async fetch(request, env, ctx) {
    // 1. 填写你的 Komari 实际源站域名（不经过 Worker 时的域名或 IP 绑定域名）
    const ORIGIN_HOSTNAME = "origin.yourdomain.com";
    
    const url = new URL(request.url);
    const pathname = url.pathname;

    // 2. 拦截前端后台页面与后端管理员 API 路径
    if (
      pathname === '/admin' || 
      pathname.startsWith('/admin/') || 
      pathname.startsWith('/api/admin')
    ) {
      return new Response('Forbidden: Admin access is disabled on this proxy.', { 
        status: 403,
        headers: { 'Content-Type': 'text/plain' }
      });
    }

    // 3. 替换主机名并转发请求
    url.hostname = ORIGIN_HOSTNAME;
    const proxyRequest = new Request(url.toString(), request);

    try {
      // Cloudflare Workers 会自动处理 WebSocket 升级
      return await fetch(proxyRequest);
    } catch (error) {
      return new Response('Bad Gateway', { status: 502 });
    }
  },
};

```

### 3. 绑定自定义域名

在 Worker 的 **Triggers** 页面，添加 **Custom Domain**（例如 `status.yourdomain.com`）。此域名即为你公开分享、仅供前台查看的无后台安全探针地址。

---

## 📝 运行原理

当用户访问绑定的自定义域名时，流量会经过以下逻辑：

```text
               ┌──> /admin (前端) ────> [ ❌ 403 Forbidden ]
               ├──> /api/admin (后端) ─> [ ❌ 403 Forbidden ]
[ 用户请求 ] ──┼──> / (前台主页) ──────> [ ✅ 转发源站 ] ──> 正常渲染
               └──> WebSocket ────────> [ ✅ 边缘透传 ] ──> 实时更新

```

---

## 📄 开源协议

本项目基于 [MIT License](https://www.google.com/search?q=LICENSE) 协议开源。
