export default {
  async fetch(request, env, ctx) {
    // 1. 在这里填写你的源站域名 (即你原本不经过 Worker 时访问的实际 Komari 域名或服务器 IP 指向的域名)
    const ORIGIN_HOSTNAME = "origin.yourdomain.com";

    const url = new URL(request.url);
    const pathname = url.pathname;

    // 2. 封禁后台相关的路径
    // 拦截前端后台页面路径 (/admin 以及 /admin/xxx)
    // 拦截后端管理员API路径 (/api/admin 以及 /api/admin/xxx)
    if (
      pathname === '/admin' || 
      pathname.startsWith('/admin/') || 
      pathname.startsWith('/api/admin')
    ) {
      // 匹配到后台路径，直接返回 403 Forbidden
      return new Response('Forbidden: Admin access is disabled on this proxy.', { 
        status: 403,
        headers: { 'Content-Type': 'text/plain' }
      });
    }

    // 3. 将请求的主机名替换为源站的主机名
    url.hostname = ORIGIN_HOSTNAME;

    // 4. 构建发往源站的新请求 (保留原始的 Method、Headers 和 Body)
    // Cloudflare Workers fetch 会自动处理 WebSocket 升级 (Komari 需要 WebSocket 进行节点通信和终端)
    const proxyRequest = new Request(url.toString(), request);

    try {
      // 5. 将请求转发给源站并返回响应给客户端
      let response = await fetch(proxyRequest);
      
      return response;
    } catch (error) {
      return new Response('Bad Gateway', { status: 502 });
    }
  },
};
