const catchAsync = require("../../utils/catchAsync");
const { cryptoBoxTransactionService } = require("../index.service");

// GET /
const queryBoxes = catchAsync(async (req, res) => {
    const result = await cryptoBoxTransactionService.queryBoxes(req.query);
    res.status(200).json({
        message: "Lấy danh sách Box thành công",
        data: result,
    });
});

// GET /notes
const getBoxesWithNotes = catchAsync(async (req, res) => {
    const result = await cryptoBoxTransactionService.getBoxesWithNotes();
    res.status(200).json({
        message: "Lấy danh sách Box có ghi chú thành công",
        data: result,
    });
});

// GET /:id
const getBox = catchAsync(async (req, res) => {
    const { box, senderInfo } =
        await cryptoBoxTransactionService.getBoxDetailById(req.params.id);
    res.status(200).json({
        message: "Lấy chi tiết Box thành công",
        data: box,
        sender: senderInfo,
    });
});

const getBoxDetailByMessengerId = catchAsync(async (req, res) => {
    const { box, senderInfo } =
        await cryptoBoxTransactionService.getBoxDetailByMessengerId(
            req.params.id
        );
    res.status(200).json({
        message: "Lấy chi tiết Box thành công",
        data: box,
        sender: senderInfo,
    });
});

// GET /:id/sender-info
const getSenderInfo = catchAsync(async (req, res) => {
    const { box, senders } = await cryptoBoxTransactionService.getSenderInfo(
        req.params.id
    );
    res.status(200).json({
        message: "Lấy thông tin người gửi thành công",
        box,
        senders,
    });
});

// PATCH /:id
const updateBox = catchAsync(async (req, res) => {
    const box = await cryptoBoxTransactionService.updateBoxById(
        req.user,
        req.params.id,
        req.body,
        req
    );
    res.status(200).json({
        status: true,
        message: "Cập nhật Box thành công",
        box,
    });
});

const updateBoxByMessengerId = catchAsync(async (req, res) => {
    const box = await cryptoBoxTransactionService.updateBoxByMessengerId(
        req.user,
        req.params.id,
        req.body,
        req
    );
    res.status(200).json({
        status: true,
        message: "Cập nhật Box thành công",
        box,
    });
});


// PATCH /:id/lock
const switchLock = catchAsync(async (req, res) => {
    const box = await cryptoBoxTransactionService.switchBoxLock(
        req.user,
        req.params.id,
        req
    );
    res.status(200).json({
        status: true,
        message: "Thay đổi trạng thái khóa Box thành công",
        data: box,
    });
});

// POST /:id/undo
const undoBox = catchAsync(async (req, res) => {
    const box = await cryptoBoxTransactionService.undoBox(
        req.user,
        req.params.id,
        req
    );
    res.status(200).json({
        status: true,
        message: "Hoàn tác Box thành công",
        data: box,
    });
});

// POST /:id/notes
const addNote = catchAsync(async (req, res) => {
    const box = await cryptoBoxTransactionService.addNoteToBox(
        req.user,
        req.params.id,
        req.body.note,
        req
    );
    res.status(200).json({
        status: true,
        message: "Thêm ghi chú thành công",
        data: box,
    });
});

// DELETE /:id/notes
const deleteNote = catchAsync(async (req, res) => {
    const box = await cryptoBoxTransactionService.deleteNoteFromBox(
        req.user,
        req.params.id,
        req.body.note,
        req
    );
    res.status(200).json({
        status: true,
        message: "Xóa ghi chú thành công",
        data: box,
    });
});

// POST /:id/reget-mess-info
const regetMessInfo = catchAsync(async (req, res) => {
    const box = await cryptoBoxTransactionService.refreshMessengerInfo(
        req.params.id
    );
    res.status(200).json({
        message: "Lấy lại thông tin box thành công",
        data: box,
    });
});

const regetMessInfoByMessengerId = catchAsync(async (req, res) => {
    const box = await cryptoBoxTransactionService.refreshMessengerInfoByMessengerId(
        req.params.id
    );
    res.status(200).json({
        message: "Lấy lại thông tin box thành công",
        data: box,
    });
});

// POST /customers/:facebookId/reget-fb-info
const regetFBInfo = catchAsync(async (req, res) => {
    const customer = await cryptoBoxTransactionService.refreshFacebookInfo(
        req.params.facebookId
    );
    res.status(200).json({
        message: "Lấy lại thông tin Facebook thành công",
        data: customer,
    });
});

const createDraftBox = catchAsync(async (req, res) => {
    const box = await cryptoBoxTransactionService.createDraftBox(
        req.body,
        req.user
    );
    res.status(200).json({
        message: "Tạo box nhap",
        data: box,
    });
});

module.exports = {
    queryBoxes,
    getBoxesWithNotes,
    getBox,
    getSenderInfo,
    updateBox,
    switchLock,
    undoBox,
    addNote,
    deleteNote,
    regetMessInfo,
    regetFBInfo,
    getBoxDetailByMessengerId,
    createDraftBox,
    updateBoxByMessengerId,
    regetMessInfoByMessengerId
};
