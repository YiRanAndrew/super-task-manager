# API 密钥配置指南

## 概述
本应用需要配置AI服务的API密钥才能正常使用AI对话和图像识别功能。

## 必需的API密钥

### 1. 智谱AI API密钥 (ZHIPU_API_KEY)
- **用途**: AI对话功能
- **获取方式**: 
  1. 访问 [智谱AI开放平台](https://open.bigmodel.cn/)
  2. 注册账号并登录
  3. 在控制台创建API密钥
- **配置方法**: 在 `.env` 文件中设置
  ```
  ZHIPU_API_KEY=your_actual_zhipu_api_key_here
  ```

### 2. OpenRouter API密钥 (OPENROUTER_API_KEY)
- **用途**: 图像识别功能
- **获取方式**:
  1. 访问 [OpenRouter](https://openrouter.ai/)
  2. 注册账号并登录
  3. 在API Keys页面创建新的API密钥
- **配置方法**: 在 `.env` 文件中设置
  ```
  OPENROUTER_API_KEY=your_actual_openrouter_api_key_here
  ```

## 配置步骤

1. **打开项目根目录下的 `.env` 文件**
2. **找到以下行并替换为真实的API密钥**:
   ```
   # AI服务配置 - 请替换为真实的API密钥
   ZHIPU_API_KEY=your_actual_zhipu_api_key_here
   OPENROUTER_API_KEY=your_actual_openrouter_api_key_here
   ```
3. **保存文件并重启开发服务器**

## 验证配置

配置完成后，应用启动时不应再显示以下警告信息：
- ⚠️ 缺少ZHIPU_API_KEY，AI对话功能将不可用
- ⚠️ 缺少OPENROUTER_API_KEY，图像识别功能将不可用

## 注意事项

- **安全性**: 请勿将真实的API密钥提交到版本控制系统
- **环境隔离**: 生产环境和开发环境应使用不同的API密钥
- **密钥保护**: 请妥善保管您的API密钥，避免泄露

## 故障排除

如果配置后仍然出现问题：
1. 检查API密钥格式是否正确
2. 确认API密钥是否有效且未过期
3. 检查网络连接是否正常
4. 重启开发服务器

## 技术支持

如需更多帮助，请参考：
- [智谱AI文档](https://open.bigmodel.cn/dev/api)
- [OpenRouter文档](https://openrouter.ai/docs)

---

## 端口锁定与代理配置（开发环境）

为遵守项目端口锁定规则，开发环境的端口配置如下（LOCKED）：

- 前端开发（Vite）：`http://localhost:5173`（端口 5173）
- 后端开发（API）：`http://localhost:8000`（端口 8000）
  - 在 `.env` 中通过 `PORT=8000` 指定后端端口
- 前端到后端的代理：`/api` 代理到 `http://localhost:8000`

约束：后续操作禁止 (MUST NOT) 修改或使用未声明的端口，除非通过 变更控制流程 获得授权。