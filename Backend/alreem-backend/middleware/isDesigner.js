function isDesigner(req, res, next) {

  if (req.user.role !== "designer") {
    return res.status(403).json({
      error: "Access denied. Only designers can perform this action."
    });
  }

  next();
}

module.exports = isDesigner;