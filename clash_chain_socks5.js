function main(config, profileName) {

  // 设置 HTTP 和 SOCKS5 代理账号密码
  config["authentication"] = [
    "passwall:MyPassword123"
  ];

  // 本机访问免密码
  config["skip-auth-prefixes"] = [
    "127.0.0.1/32",
    "::1/128"
  ];
  
  const socks5ProxyName = "自建Socks5-ISP";
  const aiGroupName = "🤖 AI专用";

  // 节点名称中包含任意关键词，就会加入 AI专用 组
  const aiKeywords = [
    "ai专用"
  ];

  const socks5Proxy = {
    name: socks5ProxyName,
    type: "socks5",
    server: "代理IP",
    port: 8888,
    username: "代理用户名",
    password: "代理密码",
    udp: true,
    "dialer-proxy": "🔰节点选择"
  };


  const aiRules = [
    // `PROCESS-NAME,codex,${aiGroupName}`,
    // `PROCESS-NAME,Codex (Aperitif),${aiGroupName}`,
    `DOMAIN-SUFFIX,chatgpt.com,${aiGroupName}`,
    `DOMAIN-SUFFIX,openai.com,${aiGroupName}`,
    `DOMAIN-SUFFIX,ipinfo.io,${aiGroupName}`
  ];

  config.proxies = Array.isArray(config.proxies)
    ? config.proxies
    : [];

  config["proxy-groups"] = Array.isArray(config["proxy-groups"])
    ? config["proxy-groups"]
    : [];

  /*
   * 添加或更新 SOCKS5 节点
   */
  const socks5Index = config.proxies.findIndex(
    proxy => proxy.name === socks5ProxyName
  );

  if (socks5Index >= 0) {
    config.proxies[socks5Index] = socks5Proxy;
  } else {
    config.proxies.push(socks5Proxy);
  }

  /*
   * 查找名称中包含关键词的已有节点
   */
  const normalizedKeywords = aiKeywords
    .filter(keyword => typeof keyword === "string")
    .map(keyword => keyword.toLowerCase());

  const aiProxyNames = config.proxies
    .filter(proxy => {
      if (!proxy.name || proxy.name === socks5ProxyName) {
        return false;
      }

      const proxyName = proxy.name.toLowerCase();

      return normalizedKeywords.some(keyword =>
        proxyName.includes(keyword)
      );
    })
    .map(proxy => proxy.name);

  /*
   * 创建或获取 AI专用 代理组
   */
  let aiGroup = config["proxy-groups"].find(
    group => group.name === aiGroupName
  );

  if (!aiGroup) {
    aiGroup = {
      name: aiGroupName,
      type: "select",
      proxies: []
    };

    config["proxy-groups"].push(aiGroup);
  }

  if (!Array.isArray(aiGroup.proxies)) {
    aiGroup.proxies = [];
  }

  /*
   * 将 SOCKS5 节点放在 AI专用 组内最前面
   */
  aiGroup.proxies = aiGroup.proxies.filter(
    proxyName => proxyName !== socks5ProxyName
  );

  aiGroup.proxies.unshift(socks5ProxyName);

  /*
   * 加入名称匹配关键词的已有节点
   */
  for (const proxyName of aiProxyNames) {
    if (!aiGroup.proxies.includes(proxyName)) {
      aiGroup.proxies.push(proxyName);
    }
  }

  /*
   * 添加直连选项
   */
  if (!aiGroup.proxies.includes("DIRECT")) {
    aiGroup.proxies.push("DIRECT");
  }

  /*
   * 将 AI 规则插入规则列表最前面
   */
  if (!Array.isArray(config.rules)) {
    config.rules = [];
  }

  config.rules = [
    ...aiRules,
    ...config.rules.filter(rule => !aiRules.includes(rule))
  ];

  return config;
}
