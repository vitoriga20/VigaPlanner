# SSH 完整使用指南

## 一、SSH 是什么？

**SSH (Secure Shell)** 是一种加密的网络协议，用于安全地远程登录和执行命令。

**在 Git 中的作用**：
- 无需每次输入用户名和密码
- 通过密钥对（公钥 + 私钥）进行身份验证
- 更安全、更方便

---

## 二、SSH 密钥的工作原理

```
┌─────────────────────────────────────────────────────────────┐
│                        你的电脑                              │
│  ┌─────────────┐     ┌─────────────┐                       │
│  │  私钥       │     │  公钥       │                       │
│  │ id_ed25519  │     │ id_ed25519.pub                      │
│  │ (保密!)     │     │ (可以公开)  │                       │
│  └──────┬──────┘     └──────┬──────┘                       │
└─────────┼───────────────────┼──────────────────────────────┘
          │                   │
          │                   │ 添加到 GitHub/GitLab
          │                   ▼
          │           ┌─────────────┐
          │           │  GitHub     │
          │           │  存储公钥    │
          │           └──────┬──────┘
          │                  │
          │    连接时验证     │
          └──────────────────┘
                     │
                     ▼
              ✅ 身份验证成功
```

---

## 三、生成 SSH 密钥

### 1. 检查是否已有密钥

```bash
ls ~/.ssh
# 查看是否有 id_ed25519 或 id_rsa
```

### 2. 生成新密钥（推荐 Ed25519）

```bash
ssh-keygen -t ed25519 -C "你的邮箱@example.com"
```

**参数说明**：
- `-t ed25519`：使用 Ed25519 算法（更安全、更短）
- `-C "邮箱"`：添加注释，方便识别

**交互过程**：
```
Enter file in which to save the key (~/.ssh/id_ed25519): [直接回车，使用默认路径]
Enter passphrase (empty for no passphrase): [可选：输入密码短语]
Enter same passphrase again: [再次输入]
```

### 3. 查看公钥

```bash
cat ~/.ssh/id_ed25519.pub
# 输出类似：ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAA... 邮箱@example.com
```

---

## 四、添加公钥到 GitHub

### 方法 1：网页添加（推荐）

1. 复制公钥内容：
   ```bash
   cat ~/.ssh/id_ed25519.pub | clip  # Windows
   # 或
   cat ~/.ssh/id_ed25519.pub | pbcopy  # macOS
   ```

2. 打开 GitHub → **Settings** → **SSH and GPG keys** → **New SSH key**

3. 粘贴公钥，保存

### 方法 2：命令行添加

```bash
gh ssh-key add ~/.ssh/id_ed25519.pub --title "My Laptop"
```

---

## 五、配置 SSH（可选但推荐）

编辑 `~/.ssh/config` 文件：

```bash
# GitHub
Host github.com
  HostName github.com
  User git
  IdentityFile ~/.ssh/id_ed25519
  AddKeysToAgent yes

# GitLab
Host gitlab.com
  HostName gitlab.com
  User git
  IdentityFile ~/.ssh/id_ed25519

# 自定义服务器示例
Host myserver
  HostName 192.168.1.100
  User username
  Port 22
  IdentityFile ~/.ssh/id_ed25519
```

**好处**：
- 简化连接命令：`ssh myserver` 代替 `ssh -p 22 username@192.168.1.100`
- 可以为不同服务器使用不同密钥

---

## 六、测试 SSH 连接

```bash
# 测试 GitHub
ssh -T git@github.com

# 成功输出：
# Hi username! You've successfully authenticated, but GitHub does not provide shell access.

# 测试 GitLab
ssh -T git@gitlab.com
```

---

## 七、常用 SSH 命令

| 命令 | 说明 |
|------|------|
| `ssh-keygen -t ed25519 -C "邮箱"` | 生成 Ed25519 密钥 |
| `ssh-keygen -t rsa -b 4096 -C "邮箱"` | 生成 RSA 密钥（兼容性更好） |
| `ssh-keygen -p -f ~/.ssh/id_ed25519` | 修改密钥密码 |
| `ssh-keygen -R hostname` | 从 known_hosts 移除主机 |
| `ssh-keyscan hostname >> ~/.ssh/known_hosts` | 添加主机公钥 |
| `ssh -T git@github.com` | 测试 GitHub 连接 |
| `ssh -vT git@github.com` | 详细调试模式 |
| `ssh-add ~/.ssh/id_ed25519` | 添加密钥到 SSH Agent |
| `ssh-add -l` | 列出已添加的密钥 |

---

## 八、Git 使用 SSH vs HTTPS

| 方式 | URL 格式 | 优缺点 |
|------|----------|--------|
| SSH | `git@github.com:user/repo.git` | 无需输入密码，更安全 |
| HTTPS | `https://github.com/user/repo.git` | 需要输入密码或 Token |

**切换远程仓库 URL**：
```bash
# 查看当前 URL
git remote -v

# 切换到 SSH
git remote set-url origin git@github.com:user/repo.git

# 切换到 HTTPS
git remote set-url origin https://github.com/user/repo.git
```

---

## 九、故障排除

### 问题 1：Host key verification failed

```bash
# 解决：添加服务器公钥
ssh-keyscan github.com >> ~/.ssh/known_hosts
```

### 问题 2：Permission denied (publickey)

```bash
# 检查密钥是否添加到 SSH Agent
ssh-add -l

# 如果没有，添加密钥
ssh-add ~/.ssh/id_ed25519

# 检查公钥是否添加到 GitHub
ssh -T git@github.com
```

### 问题 3：连接超时

```bash
# 使用详细模式查看问题
ssh -vT git@github.com

# 检查网络/防火墙
ping github.com
```

### 问题 4：多个密钥冲突

```bash
# 在 ~/.ssh/config 中指定不同密钥
Host github.com
  IdentityFile ~/.ssh/id_ed25519_github

Host gitlab.com
  IdentityFile ~/.ssh/id_ed25519_gitlab
```

---

## 十、SSH Agent（密钥管理）

SSH Agent 可以缓存你的密钥，避免每次都输入密码：

```bash
# 启动 SSH Agent（Windows PowerShell）
Start-Service ssh-agent

# 添加密钥
ssh-add ~/.ssh/id_ed25519

# 永久添加（Windows）
Get-Service ssh-agent | Set-Service -StartupType Automatic
```

---

## 十一、安全建议

| 建议 | 说明 |
|------|------|
| ✅ 使用 Ed25519 | 比 RSA 更安全、密钥更短 |
| ✅ 设置密码短语 | 即使私钥泄露，也需要密码才能使用 |
| ✅ 定期更换密钥 | 建议每年更换一次 |
| ✅ 不同服务用不同密钥 | GitHub、GitLab、服务器分别使用不同密钥 |
| ❌ 不要分享私钥 | `id_ed25519` 文件绝对不能分享 |
| ✅ 只分享公钥 | `id_ed25519.pub` 可以公开 |

---

## 十二、常见问题：known_hosts 缺少 Host Key

### 问题现象

```
Host key verification failed.
fatal: Could not read from remote repository.
```

### 原因

SSH 安全机制要求：当你第一次连接一个服务器时，SSH 会验证服务器的"指纹"（host key），防止中间人攻击。这个指纹需要存储在 `~/.ssh/known_hosts` 文件中。

### 解决方案

```bash
# 添加 GitHub 的 Host Key
ssh-keyscan github.com >> ~/.ssh/known_hosts

# 验证连接
ssh -T git@github.com
# 应该看到: Hi username! You've successfully authenticated
```

---

## 十三、文件结构说明

```
~/.ssh/
├── id_ed25519          # 私钥（保密！）
├── id_ed25519.pub      # 公钥（可分享）
├── known_hosts         # 已知主机列表
├── known_hosts.old     # 旧的主机列表备份
└── config              # SSH 配置文件（可选）
```

---

*文档创建时间：2026-04-12*
