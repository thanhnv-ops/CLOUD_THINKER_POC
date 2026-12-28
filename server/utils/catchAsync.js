const catchAsync = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch((err) => {
        // Log server (ẩn stack ở production)
        if (process.env.NODE_ENV !== "production") {
            console.error(err);
        }
        next(err);
    });
};

module.exports = catchAsync;
