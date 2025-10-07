// middleware/auth.js
const jwt = require("jsonwebtoken");
const ACCESS_SECRET = "access_secret_key";

module.exports = async (ctx, next) => {
  const authHeader = ctx.headers.authorization;
  if (!authHeader) {
    ctx.status = 401;
    ctx.body = { message: "未携带 token" };
    return;
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    ctx.status = 401;
    ctx.body = { message: "token 格式错误" };
    return;
  }

  try {
    const decoded = jwt.verify(token, ACCESS_SECRET);
    ctx.state.user = decoded; // 保存用户信息，供后续接口使用
    await next(); // 继续执行下一个中间件或路由
  } catch (err) {
    ctx.status = 401;
    ctx.body = { message: "access_token 无效或过期，请刷新" };
  }
};
