const { jwtVerify } = require("jose");

function createAuth({ supabase, keys, issuer }) {
  async function requireAuth(req, res, next) {
    const [scheme, token] = (req.headers.authorization || "").split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ error: "unauthorized" });
    }

    let payload;
    try {
      ({ payload } = await jwtVerify(token, keys, {
        issuer,
        audience: "authenticated",
        algorithms: ["ES256"],
      }));
    } catch {
      return res.status(401).json({ error: "unauthorized" });
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", payload.sub)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return res.status(401).json({ error: "unauthorized" });

    req.user = { id: payload.sub, email: payload.email, role: data.role };
    next();
  }

  function requireRole(role) {
    return (req, res, next) => {
      if (req.user?.role !== role) {
        return res.status(403).json({ error: "forbidden" });
      }
      next();
    };
  }

  return { requireAuth, requireRole };
}

module.exports = { createAuth };
