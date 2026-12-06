const asyncHandler = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((error) => {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  });

export default asyncHandler;