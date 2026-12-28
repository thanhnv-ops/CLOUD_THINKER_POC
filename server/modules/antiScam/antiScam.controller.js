const catchAsync = require("../../utils/catchAsync");
const antiScamService = require("./antiScam.service");

const getScammers = catchAsync(async (req, res) => {
    const scammers = await antiScamService.getScammers(req.query);
    res.json(scammers);
});

const createScammer = catchAsync(async (req, res) => {
    const scammers = await antiScamService.createScammer(
        req.body,
        req.files,
        req.user
    );
    res.json(scammers);
});

const updateScammer = catchAsync(async (req, res) => {
    console.log(req.user);
    const scammers = await antiScamService.updateScammer(
        req.params.id,
        req.body,
        req.files,
        req.user
    );
    res.json(scammers);
});
module.exports = {
    getScammers,
    createScammer,
    updateScammer,
};
