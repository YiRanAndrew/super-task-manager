// 临时测试文件 - 检查环境变量
import { config } from 'dotenv';
config();

console.log('环境变量测试:');
console.log('ZHIPU_API_KEY:', process.env.ZHIPU_API_KEY ? '已配置' : '未配置');
console.log('VITE_ZHIPU_API_KEY:', process.env.VITE_ZHIPU_API_KEY ? '已配置' : '未配置');
console.log('OPENROUTER_API_KEY:', process.env.OPENROUTER_API_KEY ? '已配置' : '未配置');
console.log('VITE_OPENROUTER_API_KEY:', process.env.VITE_OPENROUTER_API_KEY ? '已配置' : '未配置');