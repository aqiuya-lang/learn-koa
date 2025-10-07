const Router = require("koa-router");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const auth = require("./middleware/auth"); // 引入中间件
const { query } = require("./db");

const router = new Router();

const ACCESS_SECRET = "access_secret_key";
const REFRESH_SECRET = "refresh_secret_key";
const ACCESS_EXPIRES = "15m";
const REFRESH_EXPIRES_DAYS = 7;

// 登录接口，不需要 token
router.post("/login", async (ctx) => {
  const { username, password } = ctx.request.body;

  const users = await query("SELECT * FROM users WHERE username=?", [username]);
  if (users.length === 0) {
    ctx.status = 401;
    ctx.body = { message: "用户名或密码错误" };
    return;
  }

  const user = users[0];
  // const match = await bcrypt.compare(password, user.password);
  const match = password === user.password

  if (!match) {
    ctx.status = 401;
    ctx.body = { message: "用户名或密码错误" };
    return;
  }

  const accessToken = jwt.sign({ userId: user.id }, ACCESS_SECRET, {
    expiresIn: ACCESS_EXPIRES,
  });
  const refreshToken = jwt.sign({ userId: user.id }, REFRESH_SECRET, {
    expiresIn: `${REFRESH_EXPIRES_DAYS}d`,
  });

  const expiresAt = new Date(
    Date.now() + REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000
  );

  await query(
    "REPLACE INTO user_tokens (user_id, refresh_token, expires_at) VALUES (?, ?, ?)",
    [user.id, refreshToken, expiresAt]
  );

  ctx.body = { accessToken, refreshToken };
});

// 刷新 access_token 接口
router.post("/refresh", async (ctx) => {
  const { refreshToken } = ctx.request.body;

  if (!refreshToken) {
    ctx.status = 401;
    ctx.body = { message: "缺少 refresh_token" };
    return;
  }

  try {
    const payload = jwt.verify(refreshToken, REFRESH_SECRET);

    const rows = await query(
      "SELECT * FROM user_tokens WHERE user_id=? AND refresh_token=?",
      [payload.userId, refreshToken]
    );
    if (rows.length === 0) {
      ctx.status = 403;
      ctx.body = { message: "refresh_token 无效或已被替换" };
      return;
    }

    const newAccessToken = jwt.sign({ userId: payload.userId }, ACCESS_SECRET, {
      expiresIn: ACCESS_EXPIRES,
    });
    ctx.body = { accessToken: newAccessToken };
  } catch (err) {
    ctx.status = 401;
    ctx.body = { message: "refresh_token 过期，请重新登录" };
  }
});

// ✅ 受保护接口示例，使用中间件 auth
router.get("/profile", auth, async (ctx) => {
  // ctx.state.user 已经存了 token 信息
  ctx.body = {
    message: "验证成功",
    userId: ctx.state.user.userId,
  };
});

module.exports = router;
